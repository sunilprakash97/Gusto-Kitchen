package com.restaurant.repository;

import com.restaurant.domain.ReservationPlacementTicket;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ReservationPlacementTicketRepository extends JpaRepository<ReservationPlacementTicket, String> {}
