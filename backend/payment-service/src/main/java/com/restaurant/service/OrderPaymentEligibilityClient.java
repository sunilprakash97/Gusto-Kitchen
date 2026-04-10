package com.restaurant.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import io.github.resilience4j.circuitbreaker.annotation.CircuitBreaker;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.retry.annotation.Backoff;
import org.springframework.retry.annotation.Retryable;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.server.ResponseStatusException;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class OrderPaymentEligibilityClient {

    private final RestClient orderServiceRestClient;
    private final ObjectMapper objectMapper;

    @Retryable(
            retryFor = {RestClientException.class},
            maxAttemptsExpression = "${resilience.payment.order.retry.max-attempts:3}",
            backoff = @Backoff(
                    delayExpression = "${resilience.payment.order.retry.delay-ms:200}",
                    multiplier = 2.0,
                    random = true))
    @CircuitBreaker(name = "paymentOrderEligibility", fallbackMethod = "eligibilityFallback")
    public void assertOrderReadyForPayment(String orderId, long amountCents) {
        try {
            orderServiceRestClient
                    .get()
                    .uri(uriBuilder -> uriBuilder
                            .path("/api/internal/orders/{orderId}/payment-eligibility")
                            .queryParam("amountCents", amountCents)
                            .build(orderId))
                    .retrieve()
                    .toBodilessEntity();
        } catch (RestClientResponseException e) {
            HttpStatusCode code = e.getStatusCode();
            throw new ResponseStatusException(code, extractErrorMessage(e));
        } catch (RestClientException e) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Order service unavailable — try payment again shortly.",
                    e);
        }
    }

    @SuppressWarnings("unused")
    private void eligibilityFallback(String orderId, long amountCents, Throwable throwable) {
        throw new ResponseStatusException(
                HttpStatus.SERVICE_UNAVAILABLE,
                "Payment validation unavailable — try again shortly.",
                throwable);
    }

    private String extractErrorMessage(RestClientResponseException e) {
        String raw = e.getResponseBodyAsString();
        if (raw == null || raw.isBlank()) {
            return e.getStatusText() != null && !e.getStatusText().isBlank()
                    ? e.getStatusText()
                    : "Order service request failed";
        }
        try {
            var node = objectMapper.readTree(raw).get("error");
            if (node != null && node.isTextual()) {
                return node.asText();
            }
        } catch (Exception ignored) {
            
        }
        return raw;
    }
}
