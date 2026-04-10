package com.restaurant.domain;

import com.restaurant.dto.SeatingZone;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.time.LocalDateTime;

@Entity
@Table(schema = "reservations", name = "reservation_bookings")
@Getter
@Setter
@NoArgsConstructor
public class ReservationBooking {

    @Id
    private Long id;

    @Column(name = "guest_name", nullable = false, length = 200)
    private String guestName;

    @Column(nullable = false, length = 320)
    private String email;

    @Column(name = "party_size", nullable = false)
    private int partySize;

    @Enumerated(EnumType.STRING)
    @Column(name = "seating_zone", nullable = false, length = 32)
    private SeatingZone seatingZone;

    @Column(name = "reservation_time", nullable = false)
    private LocalDateTime reservationTime;

    @Column(name = "duration_minutes", nullable = false)
    private int durationMinutes;

    @Column(name = "meal_end_time")
    private LocalDateTime mealEndTime;

    @Column(name = "seat_released_at")
    private LocalDateTime seatReleasedAt;

    @Column(name = "placement_id", unique = true, length = 64)
    private String placementId;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();
}
