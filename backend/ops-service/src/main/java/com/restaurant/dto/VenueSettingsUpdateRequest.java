package com.restaurant.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.restaurant.domain.RestaurantVisibilityMode;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.time.LocalTime;

public record VenueSettingsUpdateRequest(
        @NotNull Boolean onlineOrdersEnabled,
        @NotNull Boolean reservationBookingEnabled,
        
        @NotBlank String reservationBookingWindow,
        
        Integer outdoorSeatCapOverride,
        Integer indoorSeatCapOverride,
        @NotNull @JsonFormat(pattern = "HH:mm") LocalTime serviceOpensAt,
        @NotNull @JsonFormat(pattern = "HH:mm") LocalTime serviceClosesAt,
        @NotNull RestaurantVisibilityMode restaurantVisibilityMode
) {}
