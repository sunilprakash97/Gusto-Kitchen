package com.restaurant.dto;

import com.fasterxml.jackson.annotation.JsonFormat;

import java.time.LocalTime;

public record ReservationStatsResponse(
        int outdoorCapacity,
        int indoorCapacity,
        int totalCapacity,
        int outdoorSeatsUsedNow,
        int indoorSeatsUsedNow,
        int outdoorSeatsAvailableNow,
        int indoorSeatsAvailableNow,
        int activeGuestBookingsNow,
        int activeWalkInSeatsOutdoor,
        int activeWalkInSeatsIndoor,
        long totalSavedBookingsInDb,
        @JsonFormat(pattern = "HH:mm") LocalTime serviceOpensAt,
        @JsonFormat(pattern = "HH:mm") LocalTime lastSeatingEndsAt,
        int graceMinutesAfterMeal,
        String walkInNote
) {}
