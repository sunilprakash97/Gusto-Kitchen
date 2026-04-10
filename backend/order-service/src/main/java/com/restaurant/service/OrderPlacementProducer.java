package com.restaurant.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.restaurant.dto.CreateOrderRequest;
import com.restaurant.kafka.order.OrderKafkaPayloadCodec;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Service;

@Service
@Slf4j
@RequiredArgsConstructor
public class OrderPlacementProducer {

    private final KafkaTemplate<String, String> kafkaTemplate;
    private final ObjectMapper objectMapper;

    @Value("${restaurant.kafka.order-placement-topic}")
    private String topic;

    public void publish(String placementId, CreateOrderRequest request) {
        try {
            String json = OrderKafkaPayloadCodec.serializePlacement(objectMapper, placementId, request);
            kafkaTemplate.send(topic, placementId, json);
            log.debug("Published order placement request {}", placementId);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException(e);
        }
    }
}
