package com.restaurant.web;

import com.restaurant.service.OrderService;
import com.stripe.exception.StripeException;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.io.IOException;
import java.nio.charset.StandardCharsets;

@RestController
@RequestMapping("/api/orders")
@RequiredArgsConstructor
public class OrderStripeWebhookController {

    private final OrderService orderService;

    @PostMapping(
            value = "/stripe-webhook",
            consumes = MediaType.APPLICATION_JSON_VALUE,
            produces = MediaType.TEXT_PLAIN_VALUE)
    public ResponseEntity<String> stripeWebhook(HttpServletRequest request) throws IOException, StripeException {
        byte[] buf = request.getInputStream().readAllBytes();
        String raw = new String(buf, StandardCharsets.UTF_8);
        String sig = request.getHeader("Stripe-Signature");
        orderService.handleStripeWebhook(raw, sig);
        return ResponseEntity.ok("ok");
    }
}
