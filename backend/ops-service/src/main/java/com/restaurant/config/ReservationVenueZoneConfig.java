package com.restaurant.config;

import com.restaurant.reservation.ReservationSlotUtc;
import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;

import java.time.ZoneId;

@Configuration
public class ReservationVenueZoneConfig {

    @Value("${restaurant.reservation.venue-zone:America/New_York}")
    private String venueZoneId;

    @PostConstruct
    void applyVenueZone() {
        ReservationSlotUtc.setVenueZone(ZoneId.of(venueZoneId));
    }
}
