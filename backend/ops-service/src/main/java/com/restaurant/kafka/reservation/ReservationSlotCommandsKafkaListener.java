package com.restaurant.kafka.reservation;

import com.fasterxml.jackson.core.JsonProcessingException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.kafka.support.Acknowledgment;
import org.springframework.stereotype.Component;
import lombok.RequiredArgsConstructor;

@Component
@Slf4j
@RequiredArgsConstructor
public class ReservationSlotCommandsKafkaListener {

    private final ReservationKafkaEventHandler eventHandler;

    @KafkaListener(
            topics = "${restaurant.kafka.reservation-slot-commands-topic}",
            groupId = "${restaurant.kafka.reservation-consumer-group-id}",
            containerFactory = "reservationKafkaListenerContainerFactory")
    public void onSlotCommand(String payload, Acknowledgment acknowledgment) {
        try {
            eventHandler.handleSlotCommand(payload);
            acknowledgment.acknowledge();
        } catch (JsonProcessingException e) {
            log.error("Malformed reservation slot command", e);
            throw new IllegalArgumentException("Invalid JSON for reservation command", e);
        }
    }
}
