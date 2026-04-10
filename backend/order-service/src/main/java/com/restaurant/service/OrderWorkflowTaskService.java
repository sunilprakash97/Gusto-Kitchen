package com.restaurant.service;

import com.restaurant.domain.OrderWorkflowTask;
import com.restaurant.repository.OrderWorkflowTaskRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import java.sql.Timestamp;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
@Slf4j
public class OrderWorkflowTaskService {

    private static final RowMapper<OrderWorkflowTask> TASK_ROW_MAPPER = (rs, rowNum) -> {
        var t = new OrderWorkflowTask();
        t.setId(rs.getString("id"));
        t.setOrderId(rs.getString("order_id"));
        t.setStepCode(rs.getString("step_code"));
        t.setDueAt(rs.getTimestamp("due_at").toInstant());
        return t;
    };

    private final JdbcTemplate jdbcTemplate;
    private final TransactionTemplate transactionTemplate;
    private final OrderWorkflowTaskRepository taskRepository;
    private final OrderWorkflowExecProducer execProducer;
    private final int stepDelayMinutes;
    private final int maxDispatchPerTick;

    public OrderWorkflowTaskService(
            JdbcTemplate jdbcTemplate,
            PlatformTransactionManager transactionManager,
            OrderWorkflowTaskRepository taskRepository,
            OrderWorkflowExecProducer execProducer,
            @Value("${restaurant.order-workflow.step-delay-minutes:5}") int stepDelayMinutes,
            @Value("${restaurant.order-workflow.max-dispatch-per-tick:50}") int maxDispatchPerTick) {
        this.jdbcTemplate = jdbcTemplate;
        this.transactionTemplate = new TransactionTemplate(transactionManager);
        this.taskRepository = taskRepository;
        this.execProducer = execProducer;
        this.stepDelayMinutes = Math.max(0, stepDelayMinutes);
        this.maxDispatchPerTick = Math.max(1, maxDispatchPerTick);
    }

    public void enqueueStep(String orderId, String stepCode, Instant dueAt) {
        var task = new OrderWorkflowTask();
        task.setId(UUID.randomUUID().toString());
        task.setOrderId(orderId);
        task.setStepCode(stepCode);
        task.setDueAt(dueAt);
        taskRepository.save(task);
        log.debug("Enqueued workflow step {} for order {} at {}", stepCode, orderId, dueAt);
    }

    
    public void enqueueFirstStepAfterPaid(String orderId, Instant from) {
        if (taskRepository.existsByOrderIdAndStepCode(orderId, "KITCHEN_ACK")) {
            log.debug("Skip duplicate KITCHEN_ACK enqueue for order {}", orderId);
            return;
        }
        enqueueStep(orderId, "KITCHEN_ACK", from.plus(stepDelayMinutes, ChronoUnit.MINUTES));
    }

    public Instant nextDueAfterNow() {
        return Instant.now().plus(stepDelayMinutes, ChronoUnit.MINUTES);
    }

    public int getStepDelayMinutes() {
        return stepDelayMinutes;
    }

    
    public void dispatchDueTasks() {
        int n = 0;
        while (n < maxDispatchPerTick) {
            Instant now = Instant.now();
            Optional<OrderWorkflowTask> claimed = Optional.ofNullable(
                            transactionTemplate.execute(status -> claimNextDue(now)))
                    .orElse(Optional.empty());
            if (claimed.isEmpty()) {
                break;
            }
            OrderWorkflowTask task = claimed.get();
            try {
                execProducer.publish(task.getOrderId(), task.getStepCode());
            } catch (RuntimeException e) {
                log.error(
                        "Workflow dispatch failed for order {} step {} — re-queueing task {}",
                        task.getOrderId(),
                        task.getStepCode(),
                        task.getId(),
                        e);
                taskRepository.save(task);
                break;
            }
            n++;
        }
    }

    private Optional<OrderWorkflowTask> claimNextDue(Instant now) {
        String sql =
                """
                DELETE FROM orders.order_workflow_tasks t
                USING (
                  SELECT id FROM orders.order_workflow_tasks
                  WHERE due_at <= ?
                  ORDER BY due_at ASC
                  LIMIT 1
                  FOR UPDATE SKIP LOCKED
                ) c
                WHERE t.id = c.id
                RETURNING t.id, t.order_id, t.step_code, t.due_at
                """;
        List<OrderWorkflowTask> rows =
                jdbcTemplate.query(sql, TASK_ROW_MAPPER, Timestamp.from(now));
        if (rows.isEmpty()) {
            return Optional.empty();
        }
        return Optional.of(rows.get(0));
    }
}
