package com.restaurant.kafka.reservation;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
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
public class ReservationPlacementResultPublisher {

    private final KafkaTemplate<String, String> kafkaTemplate;
    private final ObjectMapper objectMapper;

    @Value("${restaurant.kafka.reservation-placement-result-topic}")
    private String resultTopic;

    public void publish(
            String utcSlotKey,
            String placementId,
            String outcomeEventType,
            ReservationPlacementResultPayload payload) {
        var env = new ReservationKafkaEnvelope();
        env.setEventId(UUID.randomUUID().toString());
        env.setEventType(outcomeEventType);
        env.setEventVersion("1");
        env.setOccurredAt(Instant.now());
        env.setSlotKey(utcSlotKey);
        env.setPlacementId(placementId);
        env.setPayload(objectMapper.valueToTree(payload));
        try {
            kafkaTemplate.send(resultTopic, utcSlotKey, objectMapper.writeValueAsString(env));
            log.debug("Published result {} placement={} key={}", outcomeEventType, placementId, utcSlotKey);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Could not serialize placement result event", e);
        }
    }
}
