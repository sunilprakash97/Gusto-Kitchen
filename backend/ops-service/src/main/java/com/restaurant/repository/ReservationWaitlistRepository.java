package com.restaurant.repository;

import com.restaurant.domain.ReservationWaitlist;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ReservationWaitlistRepository extends JpaRepository<ReservationWaitlist, Long> {

    long countBySlotKeyAndStatus(String slotKey, String status);

    Optional<ReservationWaitlist> findFirstByEmailAndSlotKeyAndStatus(String email, String slotKey, String status);

    Optional<ReservationWaitlist> findFirstByOrderByIdDesc();

    List<ReservationWaitlist> findBySlotKeyAndStatusOrderByCreatedAtAsc(String slotKey, String status);

    long countByUtcSlotKeyAndStatus(String utcSlotKey, String status);

    Optional<ReservationWaitlist> findFirstByEmailAndUtcSlotKeyAndStatus(
            String email, String utcSlotKey, String status);

    List<ReservationWaitlist> findByUtcSlotKeyAndStatusOrderByCreatedAtAsc(String utcSlotKey, String status);

    List<ReservationWaitlist> findByStatusAndUtcSlotKeyIsNullOrderByCreatedAtAsc(String status);

    @Query(
            "SELECT DISTINCT w.utcSlotKey FROM ReservationWaitlist w WHERE w.status = :status AND w.utcSlotKey IS NOT NULL AND w.utcSlotKey <> ''")
    List<String> findDistinctUtcSlotKeysPending(@Param("status") String status);
}
