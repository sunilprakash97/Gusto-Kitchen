package com.restaurant.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

@Entity
@Table(schema = "reservations", name = "reservation_placement_tickets")
@Getter
@Setter
@NoArgsConstructor
public class ReservationPlacementTicket {

    @Id
    @Column(length = 36)
    private String id;

    @Column(nullable = false, length = 32)
    private String state;

    @Column(name = "reservation_id")
    private Long reservationId;

    @Column(name = "waitlist_id")
    private Long waitlistId;

    @Column(name = "queue_position")
    private Integer queuePosition;

    @Column(name = "error_message", length = 2000)
    private String errorMessage;

    @Column(name = "created_at")
    private Instant createdAt;
}
