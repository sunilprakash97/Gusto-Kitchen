package com.restaurant.dto;

import org.springframework.web.server.ResponseStatusException;

import static org.springframework.http.HttpStatus.BAD_REQUEST;

public enum ReservationBookingWindow {
    
    DAY,
    
    WEEK,
    
    MONTH;

    public static ReservationBookingWindow fromConfig(String raw) {
        if (raw == null || raw.isBlank()) {
            return WEEK;
        }
        try {
            return ReservationBookingWindow.valueOf(raw.trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(BAD_REQUEST, "reservationBookingWindow must be DAY, WEEK, or MONTH.");
        }
    }
}
