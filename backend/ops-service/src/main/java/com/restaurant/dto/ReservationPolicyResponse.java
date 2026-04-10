package com.restaurant.dto;

public record ReservationPolicyResponse(
        boolean reservationBookingEnabled,
        String reservationBookingWindow,
        int outdoorCapacityEffective,
        int indoorCapacityEffective,
        String serviceOpensAt,
        String serviceClosesAt
) {}
