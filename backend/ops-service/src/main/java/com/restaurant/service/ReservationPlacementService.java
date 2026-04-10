package com.restaurant.service;

import com.restaurant.domain.ReservationPlacementTicket;
import com.restaurant.dto.ReservationQueuedResponse;
import com.restaurant.dto.ReservationRequest;
import com.restaurant.dto.ReservationPlacementStatusResponse;
import com.restaurant.kafka.reservation.ReservationKafkaCommandProducers;
import com.restaurant.repository.ReservationPlacementTicketRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import lombok.RequiredArgsConstructor;

import java.time.Instant;
import java.util.UUID;

import static org.springframework.http.HttpStatus.NOT_FOUND;

@Service
@Slf4j
@RequiredArgsConstructor
public class ReservationPlacementService {

    private final ReservationPlacementTicketRepository ticketRepository;
    private final ReservationKafkaCommandProducers kafkaCommandProducers;

    
    public boolean isQueued(String placementId) {
        return ticketRepository
                .findById(placementId)
                .map(t -> "QUEUED".equals(t.getState()))
                .orElse(false);
    }

    public ReservationQueuedResponse enqueue(ReservationRequest request) {
        String placementId = UUID.randomUUID().toString();
        var ticket = new ReservationPlacementTicket();
        ticket.setId(placementId);
        ticket.setState("QUEUED");
        ticket.setCreatedAt(Instant.now());
        ticketRepository.save(ticket);
        try {
            kafkaCommandProducers.publishBookingRequest(placementId, request);
        } catch (RuntimeException e) {
            ticketRepository.deleteById(placementId);
            log.error("Reservation booking publish failed for ticket {}", placementId, e);
            throw e;
        }
        return new ReservationQueuedResponse(placementId, "QUEUED");
    }

    public ReservationPlacementStatusResponse status(String placementId) {
        var ticket = ticketRepository
                .findById(placementId)
                .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Unknown placement"));
        String st = ticket.getState();
        return switch (st) {
            case "QUEUED" -> ReservationPlacementStatusResponse.pending();
            case "READY", "CONFIRMED" -> {
                if (ticket.getReservationId() == null) {
                    yield ReservationPlacementStatusResponse.pending();
                }
                yield ReservationPlacementStatusResponse.confirmed(ticket.getReservationId());
            }
            case "FAILED", "REJECTED" -> ReservationPlacementStatusResponse.rejected(
                    ticket.getErrorMessage() != null ? ticket.getErrorMessage() : "Booking not available.");
            case "WAITLISTED" -> ReservationPlacementStatusResponse.waitlisted(
                    ticket.getWaitlistId() != null ? ticket.getWaitlistId() : 0L,
                    ticket.getQueuePosition() != null ? ticket.getQueuePosition() : 0,
                    ticket.getErrorMessage() != null
                            ? ticket.getErrorMessage()
                            : "You're on the waitlist for this slot.");
            default -> ReservationPlacementStatusResponse.pending();
        };
    }

    public void markConfirmed(String placementId, long reservationId) {
        ticketRepository
                .findById(placementId)
                .ifPresent(t -> {
                    t.setState("CONFIRMED");
                    t.setReservationId(reservationId);
                    t.setWaitlistId(null);
                    t.setQueuePosition(null);
                    t.setErrorMessage(null);
                    ticketRepository.save(t);
                });
    }

    
    @Deprecated
    public void markReady(String placementId, long reservationId) {
        markConfirmed(placementId, reservationId);
    }

    public void markRejected(String placementId, String error) {
        ticketRepository
                .findById(placementId)
                .ifPresent(t -> {
                    t.setState("REJECTED");
                    t.setErrorMessage(error != null && error.length() > 500 ? error.substring(0, 500) : error);
                    ticketRepository.save(t);
                });
    }

    public void markFailed(String placementId, String error) {
        markRejected(placementId, error);
    }

    public void markWaitlisted(String placementId, long waitlistId, int queuePosition, String message) {
        ticketRepository
                .findById(placementId)
                .ifPresent(t -> {
                    t.setState("WAITLISTED");
                    t.setWaitlistId(waitlistId);
                    t.setQueuePosition(queuePosition);
                    t.setReservationId(null);
                    t.setErrorMessage(message != null && message.length() > 500 ? message.substring(0, 500) : message);
                    ticketRepository.save(t);
                });
    }
}
