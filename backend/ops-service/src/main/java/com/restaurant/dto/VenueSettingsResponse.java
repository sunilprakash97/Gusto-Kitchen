package com.restaurant.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.restaurant.domain.RestaurantVisibilityMode;

import java.time.LocalTime;

public record VenueSettingsResponse(
        boolean onlineOrdersEnabled,
        boolean reservationBookingEnabled,
        ReservationBookingWindow reservationBookingWindow,
        int outdoorCapacityEffective,
        int indoorCapacityEffective,
        Integer outdoorSeatCapOverride,
        Integer indoorSeatCapOverride,
        @JsonFormat(pattern = "HH:mm") LocalTime serviceOpensAt,
        @JsonFormat(pattern = "HH:mm") LocalTime serviceClosesAt,
        RestaurantVisibilityMode restaurantVisibilityMode,
        boolean restaurantOpenNow
) {}
