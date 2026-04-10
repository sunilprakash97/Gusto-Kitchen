package com.restaurant.service;

import com.restaurant.dto.ReservationBookingWindow;
import com.restaurant.dto.VenueSettingsResponse;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class VenueReservationPolicyClient {

    private final VenueSettingsService venueSettingsService;

    public int effectiveOutdoorCap() {
        return venueSettingsService.effectiveOutdoorCap();
    }

    public int effectiveIndoorCap() {
        return venueSettingsService.effectiveIndoorCap();
    }

    public ReservationBookingWindow bookingWindow() {
        return venueSettingsService.bookingWindow();
    }

    public boolean isReservationBookingEnabled() {
        return venueSettingsService.toResponse().reservationBookingEnabled();
    }

    public void assertReservationBookingEnabled() {
        if (!isReservationBookingEnabled()) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "Table reservations are temporarily closed.");
        }
    }

    
    public java.time.LocalTime serviceOpensAt() {
        return venueSettingsService.toResponse().serviceOpensAt();
    }

    
    public java.time.LocalTime serviceClosesAt() {
        VenueSettingsResponse response = venueSettingsService.toResponse();
        return response.serviceClosesAt();
    }
}
