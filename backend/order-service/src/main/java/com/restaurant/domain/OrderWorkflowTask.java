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
@Table(schema = "orders", name = "order_workflow_tasks")
@Getter
@Setter
@NoArgsConstructor
public class OrderWorkflowTask {

    @Id
    @Column(length = 36)
    private String id;

    @Column(name = "order_id", nullable = false, length = 36)
    private String orderId;

    @Column(name = "step_code", nullable = false, length = 32)
    private String stepCode;

    @Column(name = "due_at", nullable = false)
    private Instant dueAt;
}
