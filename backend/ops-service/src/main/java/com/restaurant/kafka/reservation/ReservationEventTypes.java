package com.restaurant.kafka.reservation;

public final class ReservationEventTypes {

    private ReservationEventTypes() {}

    public static final String BOOKING_REQUEST = "BOOKING_REQUEST";
    public static final String WAITLIST_DRAIN = "WAITLIST_DRAIN";

    public static final String OUTCOME_CONFIRMED = "CONFIRMED";
    public static final String OUTCOME_WAITLISTED = "WAITLISTED";
    public static final String OUTCOME_REJECTED = "REJECTED";
}
