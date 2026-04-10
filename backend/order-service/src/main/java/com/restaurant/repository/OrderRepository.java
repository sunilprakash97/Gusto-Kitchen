package com.restaurant.repository;

import com.restaurant.domain.Order;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Collection;
import java.util.List;

public interface OrderRepository extends JpaRepository<Order, String> {

    List<Order> findByCustomerEmailOrderByCreatedAtDesc(String email);

    List<Order> findAllByOrderByCreatedAtDesc();

    List<Order> findByStatusAndCreatedAtBefore(String status, Instant createdBefore);

    long countByStatus(String status);

    long countByStatusIn(Collection<String> statuses);

    @Modifying
    @Transactional
    @Query(
            value =
                    "UPDATE orders.customer_orders SET status = 'EXPIRED', updated_at = :now WHERE id = :id AND status = 'PENDING_PAYMENT' AND created_at < :cutoff",
            nativeQuery = true)
    int expireStaleCheckout(@Param("id") String id, @Param("cutoff") Instant cutoff, @Param("now") Instant now);
}
