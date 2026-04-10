package com.restaurant.domain;

import com.restaurant.dto.SeatingPreference;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.time.LocalDateTime;

@Entity
@Table(
        schema = "reservations",
        name = "reservation_waitlist",
        indexes = {
            @Index(name = "idx_waitlist_utc_status_created", columnList = "utc_slot_key,status,created_at"),
            @Index(name = "idx_waitlist_email_utc_status", columnList = "email,utc_slot_key,status")
        })
@Getter
@Setter
@NoArgsConstructor
public class ReservationWaitlist {

    @Id
    private Long id;

    @Column(name = "placement_id", length = 64)
    private String placementId;

    @Column(name = "guest_name", nullable = false, length = 200)
    private String guestName;

    @Column(nullable = false, length = 320)
    private String email;

    @Column(name = "party_size", nullable = false)
    private int partySize;

    @Column(name = "reservation_time", nullable = false)
    private LocalDateTime reservationTime;

    @Column(name = "duration_minutes", nullable = false)
    private int durationMinutes;

    @Enumerated(EnumType.STRING)
    @Column(name = "seating_preference", nullable = false, length = 32)
    private SeatingPreference seatingPreference;

    @Column(name = "slot_key", length = 64)
    private String slotKey;

    @Column(name = "utc_slot_key", length = 80)
    private String utcSlotKey;

    @Column(nullable = false, length = 32)
    private String status = "PENDING";

    @Column(name = "queue_position_at_entry", nullable = false)
    private int queuePositionAtEntry;

    @Column(name = "fulfilled_reservation_id")
    private Long fulfilledReservationId;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();
}
