package com.restaurant.repository;

import com.restaurant.domain.OrderPlacementTicket;
import org.springframework.data.jpa.repository.JpaRepository;

public interface OrderPlacementTicketRepository extends JpaRepository<OrderPlacementTicket, String> {}
