package com.restaurant.kafka;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.restaurant.dto.OrderPaidMessage;
import com.restaurant.kafka.order.OrderKafkaPayloadCodec;
import com.restaurant.kafka.order.OrderTransientKafkaException;
import com.restaurant.service.OrderWorkflowTaskService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataAccessException;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.kafka.support.Acknowledgment;
import org.springframework.stereotype.Component;
import lombok.RequiredArgsConstructor;

import java.time.Instant;

@Component
@Slf4j
@RequiredArgsConstructor
public class OrderPaidKafkaListener {

    private final ObjectMapper objectMapper;
    private final OrderWorkflowTaskService orderWorkflowTaskService;

    @KafkaListener(
            topics = "${restaurant.kafka.order-topic}",
            groupId = "${restaurant.kafka.order-consumer-group-order-payment-service}",
            containerFactory = "orderKafkaListenerContainerFactory")
    public void onOrderPaid(String payload, Acknowledgment acknowledgment) {
        final OrderPaidMessage message;
        try {
            message = OrderKafkaPayloadCodec.parseOrderPaid(objectMapper, payload);
        } catch (JsonProcessingException e) {
            throw new IllegalArgumentException("Invalid order-paid payload", e);
        }
        log.debug("Consumed order-event for order {}", message.orderId());
        try {
            orderWorkflowTaskService.enqueueFirstStepAfterPaid(message.orderId(), Instant.now());
        } catch (DataAccessException e) {
            throw new OrderTransientKafkaException("Failed to enqueue workflow after payment", e);
        }
        acknowledgment.acknowledge();
    }
}
