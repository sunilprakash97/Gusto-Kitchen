package com.restaurant.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalTime;

@Entity
@Table(schema = "venue", name = "venue_settings")
@Getter
@Setter
@NoArgsConstructor
public class VenueSettings {

    public static final String SINGLETON_ID = "venue";

    public static final int DEFAULT_OUTDOOR_CAP = 10;
    public static final int DEFAULT_INDOOR_CAP = 15;

    @Id
    @Column(length = 32)
    private String id = SINGLETON_ID;

    @Column(name = "online_orders_enabled", nullable = false)
    private boolean onlineOrdersEnabled = true;

    @Column(name = "reservation_booking_enabled", nullable = false)
    private boolean reservationBookingEnabled = true;

    @Column(name = "reservation_booking_window", nullable = false, length = 16)
    private String reservationBookingWindow = "WEEK";

    @Column(name = "outdoor_seat_cap_override")
    private Integer outdoorSeatCapOverride;

    @Column(name = "indoor_seat_cap_override")
    private Integer indoorSeatCapOverride;

    
    @Column(name = "service_opens_at", nullable = false)
    private LocalTime serviceOpensAt = LocalTime.of(8, 0);

    
    @Column(name = "service_closes_at", nullable = false)
    private LocalTime serviceClosesAt = LocalTime.of(23, 0);

    @Enumerated(EnumType.STRING)
    @Column(name = "restaurant_visibility_mode", nullable = false, length = 24)
    private RestaurantVisibilityMode restaurantVisibilityMode = RestaurantVisibilityMode.SCHEDULE;
}
