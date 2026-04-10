package com.restaurant.kafka.reservation;

public class ReservationTransientKafkaException extends RuntimeException {

    public ReservationTransientKafkaException(String message, Throwable cause) {
        super(message, cause);
    }

    public ReservationTransientKafkaException(String message) {
        super(message);
    }
}
