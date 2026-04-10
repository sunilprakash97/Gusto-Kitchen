package com.restaurant.service;

import com.restaurant.dto.CreatePaymentIntentRequest;
import com.restaurant.dto.PaymentIntentResponse;
import com.stripe.Stripe;
import com.stripe.exception.StripeException;
import com.stripe.model.PaymentIntent;
import com.stripe.param.PaymentIntentCreateParams;
import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class StripePaymentService {

    @Value("${stripe.secret-key:}")
    private String secretKey;

    @PostConstruct
    void applyStripeKey() {
        if (secretKey != null && !secretKey.isBlank()) {
            Stripe.apiKey = secretKey;
        }
    }

    public boolean isConfigured() {
        return Stripe.apiKey != null && !Stripe.apiKey.isBlank();
    }

    public PaymentIntentResponse createPaymentIntent(CreatePaymentIntentRequest request) throws StripeException {
        var params = PaymentIntentCreateParams.builder()
                .setAmount(request.amountCents())
                .setCurrency("usd")
                .putMetadata("orderId", request.orderId())
                .addPaymentMethodType("card")
                .build();
        PaymentIntent intent = PaymentIntent.create(params);
        return new PaymentIntentResponse(intent.getClientSecret());
    }
}
