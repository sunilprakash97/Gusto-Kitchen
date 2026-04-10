package com.restaurant.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.restaurant.dto.WorkflowExecMessage;
import com.restaurant.kafka.order.OrderKafkaPayloadCodec;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Service;

@Service
@Slf4j
@RequiredArgsConstructor
public class OrderWorkflowExecProducer {

    private final KafkaTemplate<String, String> kafkaTemplate;
    private final ObjectMapper objectMapper;

    @Value("${restaurant.kafka.order-workflow-exec-topic}")
    private String topic;

    public void publish(String orderId, String stepCode) {
        try {
            var message = new WorkflowExecMessage(orderId, stepCode);
            String json = OrderKafkaPayloadCodec.serializeWorkflowExec(objectMapper, message);
            kafkaTemplate.send(topic, orderId, json);
            log.info("Published workflow exec {} for order {}", stepCode, orderId);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException(e);
        }
    }
}
