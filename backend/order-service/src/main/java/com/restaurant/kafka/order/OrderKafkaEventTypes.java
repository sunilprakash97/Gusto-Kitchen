package com.restaurant.kafka.order;

public final class OrderKafkaEventTypes {

    private OrderKafkaEventTypes() {}

    public static final String ORDER_PAID = "ORDER_PAID";
    public static final String ORDER_PLACEMENT_REQUEST = "ORDER_PLACEMENT_REQUEST";
    public static final String WORKFLOW_STEP_EXECUTE = "WORKFLOW_STEP_EXECUTE";
}
