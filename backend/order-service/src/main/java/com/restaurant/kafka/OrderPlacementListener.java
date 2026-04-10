package com.restaurant.kafka;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.restaurant.dto.OrderPlacementMessage;
import com.restaurant.kafka.order.OrderKafkaPayloadCodec;
import com.restaurant.kafka.order.OrderTransientKafkaException;
import com.restaurant.service.OrderPlacementService;
import com.restaurant.service.OrderService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataAccessException;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.kafka.support.Acknowledgment;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;
import lombok.RequiredArgsConstructor;

@Component
@Slf4j
@RequiredArgsConstructor
public class OrderPlacementListener {

    private final ObjectMapper objectMapper;
    private final OrderService orderService;
    private final OrderPlacementService orderPlacementService;

    @KafkaListener(
            topics = "${restaurant.kafka.order-placement-topic}",
            groupId = "${restaurant.kafka.order-consumer-group-order-placement-service}",
            containerFactory = "orderKafkaListenerContainerFactory")
    public void onPlacement(String payload, Acknowledgment acknowledgment) {
        final OrderPlacementMessage message;
        try {
            message = OrderKafkaPayloadCodec.parsePlacement(objectMapper, payload);
        } catch (JsonProcessingException e) {
            throw new IllegalArgumentException("Invalid order placement payload", e);
        }
        String placementId = message.placementId();
        if (!orderPlacementService.isQueued(placementId)) {
            log.debug("Skip placement {} — not QUEUED (idempotent redelivery)", placementId);
            acknowledgment.acknowledge();
            return;
        }
        try {
            var created = orderService.create(message.payload());
            orderPlacementService.markReady(placementId, created.orderId());
            log.info("Order {} created for placement {}", created.orderId(), placementId);
        } catch (ResponseStatusException e) {
            String msg = e.getReason() != null ? e.getReason() : e.getStatusCode().toString();
            log.warn("Order placement rejected placementId={} status={} msg={}", placementId, e.getStatusCode(), msg);
            orderPlacementService.markFailed(placementId, msg);
        } catch (DataAccessException e) {
            throw new OrderTransientKafkaException("Database error creating order for placement", e);
        } catch (Exception e) {
            log.error("Order placement failed for {}", placementId, e);
            String msg = e.getMessage() != null ? e.getMessage() : e.getClass().getSimpleName();
            orderPlacementService.markFailed(
                    placementId, msg.length() > 500 ? msg.substring(0, 500) : msg);
        }
        acknowledgment.acknowledge();
    }
}
