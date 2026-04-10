package com.restaurant.kafka.order;

public class OrderTransientKafkaException extends RuntimeException {

    public OrderTransientKafkaException(String message, Throwable cause) {
        super(message, cause);
    }
}
