package com.restaurant.web;

import com.restaurant.dto.StaffCustomerSummaryResponse;
import com.restaurant.dto.StaffOrderSummaryResponse;
import com.restaurant.dto.OrderDetailResponse;
import com.restaurant.service.StaffService;
import jakarta.validation.constraints.NotBlank;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import lombok.RequiredArgsConstructor;

import java.util.List;

@Validated
@RestController
@RequestMapping("/api/staff")
@RequiredArgsConstructor
public class StaffController {

    private final StaffService staffService;

    @GetMapping("/orders")
    public List<StaffOrderSummaryResponse> orders(
            @RequestParam @NotBlank String email,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String from,
            @RequestParam(required = false) String to,
            @RequestParam(required = false, defaultValue = "newest") String sort) {
        return staffService.listOrdersFiltered(email, status, q, from, to, sort);
    }

    @GetMapping("/orders/{orderId}")
    public OrderDetailResponse orderDetail(
            @PathVariable @NotBlank String orderId, @RequestParam @NotBlank String email) {
        return staffService.orderDetail(email, orderId);
    }

    @GetMapping("/customers")
    public List<StaffCustomerSummaryResponse> customers(
            @RequestParam @NotBlank String email,
            @RequestParam(required = false) String q,
            @RequestParam(required = false, defaultValue = "email") String sort) {
        return staffService.listCustomersFiltered(email, q, sort);
    }

}
