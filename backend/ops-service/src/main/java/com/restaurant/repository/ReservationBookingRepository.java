package com.restaurant.repository;

import com.restaurant.domain.ReservationBooking;
import com.restaurant.dto.SeatingZone;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface ReservationBookingRepository extends JpaRepository<ReservationBooking, Long> {

    List<ReservationBooking> findByEmailIgnoreCaseOrderByReservationTimeDesc(String email);

    List<ReservationBooking> findAllByOrderByReservationTimeDesc();

    List<ReservationBooking> findBySeatReleasedAtAfter(LocalDateTime after);

    Optional<ReservationBooking> findFirstByOrderByIdDesc();

    Optional<ReservationBooking> findByPlacementId(String placementId);

    List<ReservationBooking> findBySeatingZoneAndReservationTimeBeforeAndSeatReleasedAtAfter(
            SeatingZone seatingZone, LocalDateTime endExclusive, LocalDateTime startExclusive);

    List<ReservationBooking> findByReservationTimeLessThanEqualAndSeatReleasedAtGreaterThan(
            LocalDateTime nowInclusive, LocalDateTime nowExclusive);
}
