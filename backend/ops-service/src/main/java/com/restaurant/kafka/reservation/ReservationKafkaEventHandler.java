package com.restaurant.kafka.reservation;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.restaurant.dto.ReservationRequest;
import com.restaurant.dto.ReservationWorkflowResult;
import com.restaurant.service.ReservationPlacementService;
import com.restaurant.service.ReservationService;
import com.restaurant.service.ReservationService.WaitlistDrainResult;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataAccessException;
import org.springframework.stereotype.Service;
import lombok.RequiredArgsConstructor;

import java.util.List;

@Service
@Slf4j
@RequiredArgsConstructor
public class ReservationKafkaEventHandler {

    private final ObjectMapper objectMapper;
    private final ReservationService reservationService;
    private final ReservationPlacementService placementService;
    private final ReservationPlacementResultPublisher resultPublisher;

    
    public void handleSlotCommand(String json) throws JsonProcessingException {
        ReservationKafkaEnvelope env = objectMapper.readValue(json, ReservationKafkaEnvelope.class);
        String type = env.getEventType();
        if (type == null || type.isBlank()) {
            throw new IllegalArgumentException("Reservation command missing eventType");
        }
        if (ReservationEventTypes.WAITLIST_DRAIN.equals(type)) {
            handleDrainEnvelope(env);
        } else if (ReservationEventTypes.BOOKING_REQUEST.equals(type)) {
            handleBookingEnvelope(env);
        } else {
            throw new IllegalArgumentException("Unknown reservation command eventType: " + type);
        }
    }

    private void handleBookingEnvelope(ReservationKafkaEnvelope env) throws JsonProcessingException {
        String placementId = env.getPlacementId();
        if (placementId == null || placementId.isBlank()) {
            throw new IllegalArgumentException("BOOKING_REQUEST missing placementId");
        }
        String utcSlot = env.getSlotKey();
        if (utcSlot == null || utcSlot.isBlank()) {
            rejectAndPublish(placementId, "", "Missing UTC slot key");
            return;
        }
        if (env.getPayload() == null || env.getPayload().isNull()) {
            rejectAndPublish(placementId, utcSlot, "Missing booking payload");
            return;
        }
        ReservationRequest request = objectMapper.treeToValue(env.getPayload(), ReservationRequest.class);

        if (!placementService.isQueued(placementId)) {
            log.debug("Skip booking event; placement {} not QUEUED", placementId);
            return;
        }

        ReservationWorkflowResult outcome;
        try {
            outcome = reservationService.processKafkaBooking(request, placementId, utcSlot);
        } catch (DataAccessException e) {
            throw new ReservationTransientKafkaException("Transient database failure", e);
        }

        if (outcome instanceof ReservationWorkflowResult.Confirmed c) {
            placementService.markConfirmed(placementId, c.reservation().id());
            publishOutcome(utcSlot, placementId, ReservationEventTypes.OUTCOME_CONFIRMED, c);
        } else if (outcome instanceof ReservationWorkflowResult.Rejected r) {
            placementService.markRejected(placementId, r.reason());
            publishRejected(utcSlot, placementId, r.reason());
        } else if (outcome instanceof ReservationWorkflowResult.Waitlisted w) {
            placementService.markWaitlisted(placementId, w.waitlistId(), w.queuePosition(), w.message());
            publishWaitlisted(utcSlot, placementId, w);
        }
    }

    private void rejectAndPublish(String placementId, String utcSlot, String reason) {
        placementService.markRejected(placementId, reason);
        if (utcSlot != null && !utcSlot.isBlank()) {
            publishRejected(utcSlot, placementId, reason);
        }
    }

    private void handleDrainEnvelope(ReservationKafkaEnvelope env) {
        String utcSlot = env.getSlotKey();
        if (utcSlot == null || utcSlot.isBlank()) {
            throw new IllegalArgumentException("WAITLIST_DRAIN missing slotKey");
        }
        List<WaitlistDrainResult> results;
        try {
            results = reservationService.drainWaitlistForUtcSlot(utcSlot);
        } catch (DataAccessException e) {
            throw new ReservationTransientKafkaException("Transient database failure during drain", e);
        }
        for (WaitlistDrainResult r : results) {
            placementService.markConfirmed(r.placementId(), r.reservationId());
            var payload = new ReservationPlacementResultPayload();
            payload.setOutcome(ReservationEventTypes.OUTCOME_CONFIRMED);
            payload.setReservationId(r.reservationId());
            payload.setMessage("Promoted from waitlist.");
            resultPublisher.publish(
                    r.utcSlotKey(), r.placementId(), ReservationEventTypes.OUTCOME_CONFIRMED, payload);
        }
    }

    private void publishOutcome(
            String utcSlot,
            String placementId,
            String outcomeType,
            ReservationWorkflowResult.Confirmed c) {
        var payload = new ReservationPlacementResultPayload();
        payload.setOutcome(outcomeType);
        payload.setReservationId(c.reservation().id());
        payload.setMessage("Reservation confirmed.");
        resultPublisher.publish(utcSlot, placementId, outcomeType, payload);
    }

    private void publishRejected(String utcSlot, String placementId, String reason) {
        var payload = new ReservationPlacementResultPayload();
        payload.setOutcome(ReservationEventTypes.OUTCOME_REJECTED);
        payload.setRejectReason(reason);
        resultPublisher.publish(utcSlot, placementId, ReservationEventTypes.OUTCOME_REJECTED, payload);
    }

    private void publishWaitlisted(String utcSlot, String placementId, ReservationWorkflowResult.Waitlisted w) {
        var payload = new ReservationPlacementResultPayload();
        payload.setOutcome(ReservationEventTypes.OUTCOME_WAITLISTED);
        payload.setWaitlistId(w.waitlistId());
        payload.setQueuePosition(w.queuePosition());
        payload.setMessage(w.message());
        resultPublisher.publish(utcSlot, placementId, ReservationEventTypes.OUTCOME_WAITLISTED, payload);
    }
}
