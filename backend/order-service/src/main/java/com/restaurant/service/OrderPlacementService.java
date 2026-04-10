package com.restaurant.service;

import com.restaurant.domain.OrderPlacementTicket;
import com.restaurant.dto.CreateOrderQueuedResponse;
import com.restaurant.dto.CreateOrderRequest;
import com.restaurant.dto.OrderPlacementStatusResponse;
import com.restaurant.repository.OrderPlacementTicketRepository;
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
public class OrderPlacementService {

    private final OrderPlacementTicketRepository ticketRepository;
    private final OrderPlacementProducer placementProducer;

    
    public boolean isQueued(String placementId) {
        return ticketRepository
                .findById(placementId)
                .map(t -> "QUEUED".equals(t.getState()))
                .orElse(false);
    }

    public CreateOrderQueuedResponse enqueue(CreateOrderRequest request) {
        String placementId = UUID.randomUUID().toString();
        var ticket = new OrderPlacementTicket();
        ticket.setId(placementId);
        ticket.setState("QUEUED");
        ticket.setCreatedAt(Instant.now());
        ticketRepository.save(ticket);
        try {
            placementProducer.publish(placementId, request);
        } catch (RuntimeException e) {
            ticketRepository.deleteById(placementId);
            log.error("Order placement publish failed for ticket {}", placementId, e);
            throw e;
        }
        return new CreateOrderQueuedResponse(placementId, "QUEUED");
    }

    public OrderPlacementStatusResponse status(String placementId) {
        var ticket = ticketRepository
                .findById(placementId)
                .orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Unknown placement"));
        return switch (ticket.getState()) {
            case "QUEUED" -> OrderPlacementStatusResponse.pending();
            case "READY" -> OrderPlacementStatusResponse.ready(ticket.getOrderId(), "PENDING_PAYMENT");
            case "FAILED" -> OrderPlacementStatusResponse.failed(
                    ticket.getErrorMessage() != null ? ticket.getErrorMessage() : "Placement failed");
            default -> OrderPlacementStatusResponse.pending();
        };
    }

    public void markReady(String placementId, String orderId) {
        ticketRepository
                .findById(placementId)
                .ifPresent(t -> {
                    t.setState("READY");
                    t.setOrderId(orderId);
                    ticketRepository.save(t);
                });
    }

    public void markFailed(String placementId, String error) {
        ticketRepository
                .findById(placementId)
                .ifPresent(t -> {
                    t.setState("FAILED");
                    t.setErrorMessage(error != null && error.length() > 500 ? error.substring(0, 500) : error);
                    ticketRepository.save(t);
                });
    }
}
