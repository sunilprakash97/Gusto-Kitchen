package com.restaurant.repository;

import com.restaurant.domain.OrderWorkflowTask;
import org.springframework.data.jpa.repository.JpaRepository;

public interface OrderWorkflowTaskRepository extends JpaRepository<OrderWorkflowTask, String> {

    boolean existsByOrderIdAndStepCode(String orderId, String stepCode);
}
