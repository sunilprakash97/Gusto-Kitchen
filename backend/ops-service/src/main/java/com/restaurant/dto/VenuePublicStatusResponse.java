package com.restaurant.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.restaurant.domain.RestaurantVisibilityMode;

import java.time.LocalTime;

public record VenuePublicStatusResponse(
        boolean onlineOrdersOpen,
        boolean reservationBookingEnabled,
        ReservationBookingWindow reservationBookingWindow,
        int outdoorCapacity,
        int indoorCapacity,
        @JsonFormat(pattern = "HH:mm") LocalTime serviceOpensAt,
        @JsonFormat(pattern = "HH:mm") LocalTime serviceClosesAt,
        RestaurantVisibilityMode restaurantVisibilityMode,
        boolean restaurantOpenNow
) {}
