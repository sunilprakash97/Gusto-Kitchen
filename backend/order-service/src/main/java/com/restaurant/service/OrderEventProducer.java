package com.restaurant.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.restaurant.dto.OrderPaidMessage;
import com.restaurant.kafka.order.OrderKafkaPayloadCodec;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Service;

@Service
@Slf4j
@RequiredArgsConstructor
public class OrderEventProducer {

    private final KafkaTemplate<String, String> kafkaTemplate;
    private final ObjectMapper objectMapper;

    @Value("${restaurant.kafka.order-topic}")
    private String topic;

    public void publishPaid(OrderPaidMessage message) {
        try {
            String json = OrderKafkaPayloadCodec.serializeOrderPaid(objectMapper, message);
            kafkaTemplate.send(topic, message.orderId(), json);
            log.info("Published order-paid event for {}", message.orderId());
        } catch (JsonProcessingException e) {
            log.error("Failed to serialize order event", e);
            throw new IllegalStateException(e);
        }
    }
}
