package com.restaurant.kafka.order;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.restaurant.dto.CreateOrderRequest;
import com.restaurant.dto.OrderPaidMessage;
import com.restaurant.dto.OrderPlacementMessage;
import com.restaurant.dto.WorkflowExecMessage;

import java.time.Instant;
import java.util.UUID;

public final class OrderKafkaPayloadCodec {

    private OrderKafkaPayloadCodec() {}

    public static String serializeOrderPaid(ObjectMapper om, OrderPaidMessage body) throws JsonProcessingException {
        return serialize(om, OrderKafkaEventTypes.ORDER_PAID, body.orderId(), null, body);
    }

    public static String serializePlacement(ObjectMapper om, String placementId, CreateOrderRequest body)
            throws JsonProcessingException {
        return serialize(om, OrderKafkaEventTypes.ORDER_PLACEMENT_REQUEST, null, placementId, body);
    }

    public static String serializeWorkflowExec(ObjectMapper om, WorkflowExecMessage body) throws JsonProcessingException {
        return serialize(om, OrderKafkaEventTypes.WORKFLOW_STEP_EXECUTE, body.orderId(), null, body);
    }

    private static String serialize(
            ObjectMapper om, String eventType, String orderId, String placementId, Object payloadBody)
            throws JsonProcessingException {
        var env = new OrderKafkaEnvelope();
        env.setEventId(UUID.randomUUID().toString());
        env.setEventType(eventType);
        env.setEventVersion("1");
        env.setOccurredAt(Instant.now());
        env.setOrderId(orderId);
        env.setPlacementId(placementId);
        env.setPayload(om.valueToTree(payloadBody));
        return om.writeValueAsString(env);
    }

    public static OrderPaidMessage parseOrderPaid(ObjectMapper om, String json) throws JsonProcessingException {
        JsonNode root = om.readTree(json);
        if (isEnveloped(root)) {
            OrderKafkaEnvelope env = om.treeToValue(root, OrderKafkaEnvelope.class);
            validateType(env, OrderKafkaEventTypes.ORDER_PAID);
            return om.treeToValue(env.getPayload(), OrderPaidMessage.class);
        }
        return om.treeToValue(root, OrderPaidMessage.class);
    }

    public static OrderPlacementMessage parsePlacement(ObjectMapper om, String json) throws JsonProcessingException {
        JsonNode root = om.readTree(json);
        if (isEnveloped(root)) {
            OrderKafkaEnvelope env = om.treeToValue(root, OrderKafkaEnvelope.class);
            validateType(env, OrderKafkaEventTypes.ORDER_PLACEMENT_REQUEST);
            String placementId = env.getPlacementId();
            if (placementId == null || placementId.isBlank()) {
                throw new IllegalArgumentException("ORDER_PLACEMENT_REQUEST missing placementId on envelope");
            }
            var payload = om.treeToValue(env.getPayload(), CreateOrderRequest.class);
            return new OrderPlacementMessage(placementId, payload);
        }
        return om.treeToValue(root, OrderPlacementMessage.class);
    }

    public static WorkflowExecMessage parseWorkflowExec(ObjectMapper om, String json) throws JsonProcessingException {
        JsonNode root = om.readTree(json);
        if (isEnveloped(root)) {
            OrderKafkaEnvelope env = om.treeToValue(root, OrderKafkaEnvelope.class);
            validateType(env, OrderKafkaEventTypes.WORKFLOW_STEP_EXECUTE);
            return om.treeToValue(env.getPayload(), WorkflowExecMessage.class);
        }
        return om.treeToValue(root, WorkflowExecMessage.class);
    }

    private static boolean isEnveloped(JsonNode root) {
        return root != null && root.hasNonNull("eventType") && root.has("payload");
    }

    private static void validateType(OrderKafkaEnvelope env, String expected) {
        if (!expected.equals(env.getEventType())) {
            throw new IllegalArgumentException("Expected " + expected + ", got " + env.getEventType());
        }
        if (env.getPayload() == null || env.getPayload().isNull()) {
            throw new IllegalArgumentException("Envelope missing payload for " + expected);
        }
    }
}
