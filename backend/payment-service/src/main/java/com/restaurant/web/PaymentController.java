package com.restaurant.web;

import com.restaurant.dto.CreatePaymentIntentRequest;
import com.restaurant.dto.PaymentIntentResponse;
import com.restaurant.service.OrderPaymentEligibilityClient;
import com.restaurant.service.StripePaymentService;
import com.stripe.exception.StripeException;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import lombok.RequiredArgsConstructor;

@Validated
@RestController
@RequestMapping("/api/payments")
@RequiredArgsConstructor
public class PaymentController {

    private final StripePaymentService stripePaymentService;
    private final OrderPaymentEligibilityClient orderPaymentEligibilityClient;

    @PostMapping("/create-payment-intent")
    public PaymentIntentResponse create(@Valid @RequestBody CreatePaymentIntentRequest request)
            throws StripeException {
        if (!stripePaymentService.isConfigured()) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Stripe is not configured (set STRIPE_SECRET_KEY)"
            );
        }
        orderPaymentEligibilityClient.assertOrderReadyForPayment(request.orderId(), request.amountCents());
        return stripePaymentService.createPaymentIntent(request);
    }
}
