package com.restaurant.service;

import com.stripe.Stripe;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class StripePaymentServiceTest {

    @AfterEach
    void cleanup() {
        Stripe.apiKey = null;
    }

    @Test
    void applyStripeKey_setsApiKeyWhenProvided() {
        StripePaymentService service = new StripePaymentService();
        ReflectionTestUtils.setField(service, "secretKey", "sk_test_123");

        service.applyStripeKey();

        assertTrue(service.isConfigured());
    }

    @Test
    void applyStripeKey_keepsUnconfiguredWhenBlank() {
        StripePaymentService service = new StripePaymentService();
        ReflectionTestUtils.setField(service, "secretKey", " ");

        service.applyStripeKey();

        assertFalse(service.isConfigured());
    }
}
