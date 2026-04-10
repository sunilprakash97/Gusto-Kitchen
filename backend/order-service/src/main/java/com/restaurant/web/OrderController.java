package com.restaurant.web;

import com.restaurant.dto.ConfirmPaymentRequest;
import com.restaurant.dto.CreateOrderQueuedResponse;
import com.restaurant.dto.CreateOrderRequest;
import com.restaurant.dto.OrderDetailResponse;
import com.restaurant.dto.OrderPlacementStatusResponse;
import com.restaurant.dto.OrderSummaryResponse;
import com.restaurant.service.OrderPlacementService;
import com.restaurant.service.OrderService;
import com.restaurant.service.VenueOrderPolicyClient;
import com.stripe.exception.StripeException;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import lombok.extern.slf4j.Slf4j;
import lombok.RequiredArgsConstructor;

import java.util.List;

import static org.springframework.http.HttpStatus.ACCEPTED;
import static org.springframework.http.HttpStatus.BAD_REQUEST;

@Validated
@RestController
@RequestMapping("/api/orders")
@Slf4j
@RequiredArgsConstructor
public class OrderController {

    private final OrderService orderService;
    private final OrderPlacementService orderPlacementService;
    private final VenueOrderPolicyClient venueOrderPolicyClient;

    
    @PostMapping
    @ResponseStatus(ACCEPTED)
    public CreateOrderQueuedResponse create(@Valid @RequestBody CreateOrderRequest request) {
        venueOrderPolicyClient.assertOnlineOrdersEnabled();
        return orderPlacementService.enqueue(request);
    }

    @GetMapping("/placement/{placementId}")
    public OrderPlacementStatusResponse placementStatus(@PathVariable @NotBlank String placementId) {
        return orderPlacementService.status(placementId);
    }

    @PostMapping("/{orderId}/confirm-payment")
    public void confirmPayment(
            @PathVariable @NotBlank String orderId,
            @Valid @RequestBody ConfirmPaymentRequest request) throws StripeException {
        if (!orderId.equals(request.orderId())) {
            throw new ResponseStatusException(BAD_REQUEST, "Path order id must match body");
        }
        log.info("POST confirm-payment orderId={} email={}", orderId, request.customerEmail());
        orderService.confirmPayment(request);
        log.info("confirm-payment finished for orderId={}", orderId);
    }

    @GetMapping
    public List<OrderSummaryResponse> list(@RequestParam @NotBlank String email) {
        return orderService.listForCustomer(email);
    }

    @GetMapping("/{orderId}")
    public OrderDetailResponse detail(
            @PathVariable @NotBlank String orderId,
            @RequestParam @NotBlank String email) {
        return orderService.detailForCustomer(orderId, email);
    }
}
