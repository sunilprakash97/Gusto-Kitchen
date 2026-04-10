package com.restaurant.config;

import com.restaurant.service.OrderWorkflowTaskService;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class OrderWorkflowDispatchJob {

    private final OrderWorkflowTaskService workflowTaskService;

    @Scheduled(fixedDelayString = "${restaurant.order-workflow.dispatch-interval-ms:10000}")
    public void dispatchDueWorkflowTasks() {
        workflowTaskService.dispatchDueTasks();
    }
}
