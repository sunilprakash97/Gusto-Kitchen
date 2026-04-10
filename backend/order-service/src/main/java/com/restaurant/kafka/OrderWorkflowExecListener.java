package com.restaurant.kafka;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.restaurant.dto.WorkflowExecMessage;
import com.restaurant.kafka.order.OrderKafkaPayloadCodec;
import com.restaurant.kafka.order.OrderTransientKafkaException;
import com.restaurant.service.OrderService;
import com.restaurant.service.OrderWorkflowTaskService;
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
public class OrderWorkflowExecListener {

    private final ObjectMapper objectMapper;
    private final OrderService orderService;
    private final OrderWorkflowTaskService workflowTaskService;

    @KafkaListener(
            topics = "${restaurant.kafka.order-workflow-exec-topic}",
            groupId = "${restaurant.kafka.order-consumer-group-order-workflow-service}",
            containerFactory = "orderKafkaListenerContainerFactory")
    public void onWorkflowExec(String payload, Acknowledgment acknowledgment) {
        final WorkflowExecMessage message;
        try {
            message = OrderKafkaPayloadCodec.parseWorkflowExec(objectMapper, payload);
        } catch (JsonProcessingException e) {
            throw new IllegalArgumentException("Invalid workflow exec payload", e);
        }
        try {
            boolean advanced = orderService.tryAdvanceWorkflowStep(message.orderId(), message.stepCode());
            if (advanced) {
                String next = nextStepCode(message.stepCode());
                if (next != null) {
                    workflowTaskService.enqueueStep(message.orderId(), next, workflowTaskService.nextDueAfterNow());
                }
            }
        } catch (ResponseStatusException e) {
            log.warn(
                    "Workflow exec skipped order={} step={}: {}",
                    message.orderId(),
                    message.stepCode(),
                    e.getReason());
        } catch (DataAccessException e) {
            throw new OrderTransientKafkaException("Database error during workflow step", e);
        }
        acknowledgment.acknowledge();
    }

    private static String nextStepCode(String current) {
        return switch (current) {
            case "KITCHEN_ACK" -> "PREPARING";
            case "PREPARING" -> "READY";
            case "READY" -> "COMPLETE";
            default -> null;
        };
    }
}
