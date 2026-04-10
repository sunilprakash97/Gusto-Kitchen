package com.restaurant.web;

import com.restaurant.dto.OrderPipelineCounts;
import com.restaurant.repository.OrderRepository;
import com.restaurant.service.StaffAuthService;
import jakarta.validation.constraints.NotBlank;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import lombok.RequiredArgsConstructor;

import java.util.List;

@Validated
@RestController
@RequestMapping("/api/staff/operations")
@RequiredArgsConstructor
public class StaffOrderPipelineController {

    private static final List<String> IN_PROGRESS_STATUSES =
            List.of("PAID", "KITCHEN_ACK", "PREPARING", "READY");

    private final OrderRepository orderRepository;
    private final StaffAuthService staffAuthService;

    @GetMapping("/order-pipeline-counts")
    public OrderPipelineCounts orderPipelineCounts(@RequestParam @NotBlank String email) {
        staffAuthService.assertStaffEmail(email);
        long total = orderRepository.count();
        long completed = orderRepository.countByStatus("COMPLETE");
        long inProgress = orderRepository.countByStatusIn(IN_PROGRESS_STATUSES);
        return new OrderPipelineCounts(total, inProgress, completed);
    }
}
