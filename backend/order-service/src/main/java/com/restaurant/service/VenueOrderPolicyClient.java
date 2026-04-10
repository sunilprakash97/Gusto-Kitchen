package com.restaurant.service;

import com.restaurant.dto.OrderPlacementPolicyResponse;
import io.github.resilience4j.circuitbreaker.annotation.CircuitBreaker;
import org.springframework.retry.annotation.Backoff;
import org.springframework.retry.annotation.Retryable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.server.ResponseStatusException;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class VenueOrderPolicyClient {

    private final RestClient venueServiceRestClient;

    @Retryable(
            retryFor = {RestClientException.class},
            maxAttemptsExpression = "${resilience.order.venue.retry.max-attempts:3}",
            backoff = @Backoff(
                    delayExpression = "${resilience.order.venue.retry.delay-ms:200}",
                    multiplier = 2.0,
                    random = true))
    @CircuitBreaker(name = "orderVenuePolicy", fallbackMethod = "policyFallback")
    public void assertOnlineOrdersEnabled() {
        try {
            var p = venueServiceRestClient
                    .get()
                    .uri("/api/internal/venue-settings/order-placement-policy")
                    .retrieve()
                    .body(OrderPlacementPolicyResponse.class);
            if (p == null || !p.onlineOrdersEnabled()) {
                throw new ResponseStatusException(
                        HttpStatus.FORBIDDEN, "Online orders are temporarily closed.");
            }
            if (!p.restaurantAcceptingGuestsNow()) {
                throw new ResponseStatusException(
                        HttpStatus.FORBIDDEN, "We’re closed right now — online ordering will resume when we reopen.");
            }
        } catch (ResponseStatusException e) {
            throw e;
        } catch (RestClientResponseException e) {
            if (e.getStatusCode().value() >= 400 && e.getStatusCode().value() < 500) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_GATEWAY, "Venue service rejected policy request");
            }
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE, "Venue service unavailable — try again shortly");
        } catch (RestClientException e) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE, "Venue service unavailable — try again shortly", e);
        }
    }

    @SuppressWarnings("unused")
    private void policyFallback(Throwable throwable) {
        throw new ResponseStatusException(
                HttpStatus.SERVICE_UNAVAILABLE,
                "Venue policy unavailable — try again shortly.",
                throwable);
    }
}
