package com.restaurant.kafka.reservation;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.restaurant.dto.ReservationRequest;
import com.restaurant.reservation.ReservationSlotUtc;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.UUID;

@Component
@Slf4j
@RequiredArgsConstructor
public class ReservationKafkaCommandProducers {

    private final KafkaTemplate<String, String> kafkaTemplate;
    private final ObjectMapper objectMapper;

    
    @Value("${restaurant.kafka.reservation-slot-commands-topic}")
    private String slotCommandsTopic;

    public void publishBookingRequest(String placementId, ReservationRequest request) {
        String utcKey = ReservationSlotUtc.localStartToUtcSlotKey(
                request.reservationTime(), ReservationSlotUtc.venueZone());
        var env = new ReservationKafkaEnvelope();
        env.setEventId(UUID.randomUUID().toString());
        env.setEventType(ReservationEventTypes.BOOKING_REQUEST);
        env.setEventVersion("1");
        env.setOccurredAt(Instant.now());
        env.setSlotKey(utcKey);
        env.setPlacementId(placementId);
        env.setPayload(objectMapper.valueToTree(request));
        try {
            kafkaTemplate.send(slotCommandsTopic, utcKey, objectMapper.writeValueAsString(env));
            log.debug("Published BOOKING_REQUEST placement={} key={}", placementId, utcKey);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Could not serialize reservation booking event", e);
        }
    }

    public void publishWaitlistDrain(String utcSlotKey) {
        var env = new ReservationKafkaEnvelope();
        env.setEventId(UUID.randomUUID().toString());
        env.setEventType(ReservationEventTypes.WAITLIST_DRAIN);
        env.setEventVersion("1");
        env.setOccurredAt(Instant.now());
        env.setSlotKey(utcSlotKey);
        env.setPlacementId(null);
        env.setPayload(objectMapper.createObjectNode());
        try {
            kafkaTemplate.send(slotCommandsTopic, utcSlotKey, objectMapper.writeValueAsString(env));
            log.debug("Published WAITLIST_DRAIN key={} topic={}", utcSlotKey, slotCommandsTopic);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Could not serialize waitlist drain event", e);
        }
    }
}
