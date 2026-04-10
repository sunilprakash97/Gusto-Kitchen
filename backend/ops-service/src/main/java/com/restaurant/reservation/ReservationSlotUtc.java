package com.restaurant.reservation;

import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;

public final class ReservationSlotUtc {

    private static volatile ZoneId venueZone = ZoneId.of("America/New_York");

    private ReservationSlotUtc() {}

    
    public static ZoneId venueZone() {
        return venueZone;
    }

    public static void setVenueZone(ZoneId zone) {
        venueZone = zone;
    }

    
    public static String localStartToUtcSlotKey(LocalDateTime localWallClock, ZoneId zone) {
        Instant instant = localWallClock.atZone(zone).toInstant();
        return DateTimeFormatter.ISO_INSTANT.format(instant);
    }
}
