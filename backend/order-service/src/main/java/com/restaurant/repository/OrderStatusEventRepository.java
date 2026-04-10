package com.restaurant.repository;

import com.restaurant.domain.OrderStatusEvent;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface OrderStatusEventRepository extends JpaRepository<OrderStatusEvent, String> {

    List<OrderStatusEvent> findByOrderIdOrderByAtAsc(String orderId);
}
