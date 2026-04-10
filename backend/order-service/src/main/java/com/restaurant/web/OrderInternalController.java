package com.restaurant.web;

import com.restaurant.service.OrderService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/internal/orders")
@RequiredArgsConstructor
public class OrderInternalController {

    private final OrderService orderService;

    @GetMapping("/{orderId}/payment-eligibility")
    public ResponseEntity<Void> paymentEligibility(
            @PathVariable String orderId,
            @RequestParam("amountCents") long amountCents) {
        orderService.assertOrderReadyForPayment(orderId, amountCents);
        return ResponseEntity.noContent().build();
    }
}
