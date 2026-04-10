package com.restaurant.gateway;

import org.junit.jupiter.api.Test;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.http.HttpStatus;
import org.springframework.mock.http.server.reactive.MockServerHttpRequest;
import org.springframework.mock.web.server.MockServerWebExchange;
import org.springframework.core.Ordered;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

import java.lang.reflect.Method;
import java.net.InetSocketAddress;
import java.util.concurrent.atomic.AtomicInteger;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.junit.jupiter.api.Assertions.assertNull;

class IpRateLimitGatewayFilterTest {

    @Test
    void filter_limitsRequestsWithinWindowPerClient() {
        IpRateLimitGatewayFilter filter = new IpRateLimitGatewayFilter();
        ReflectionTestUtils.setField(filter, "maxPerMinute", 1);

        MockServerHttpRequest request = MockServerHttpRequest.get("/api/menu")
                .remoteAddress(new InetSocketAddress("127.0.0.1", 12345))
                .build();
        MockServerWebExchange exchange = MockServerWebExchange.from(request);
        GatewayFilterChain chain = ex -> Mono.empty();

        filter.filter(exchange, chain).block();
        filter.filter(exchange, chain).block();

        assertEquals(HttpStatus.TOO_MANY_REQUESTS, exchange.getResponse().getStatusCode());
    }

    @Test
    void filter_doesNotRateLimitOptionsPreflight() {
        IpRateLimitGatewayFilter filter = new IpRateLimitGatewayFilter();
        ReflectionTestUtils.setField(filter, "maxPerMinute", 1);

        AtomicInteger chainCalls = new AtomicInteger();
        GatewayFilterChain chain = ex -> {
            chainCalls.incrementAndGet();
            return Mono.empty();
        };

        MockServerHttpRequest req1 = MockServerHttpRequest.options("/api/orders")
                .remoteAddress(new InetSocketAddress("192.0.2.1", 12345))
                .build();
        MockServerWebExchange ex1 = MockServerWebExchange.from(req1);
        filter.filter(ex1, chain).block();

        MockServerHttpRequest req2 = MockServerHttpRequest.options("/api/orders")
                .remoteAddress(new InetSocketAddress("192.0.2.1", 12345))
                .build();
        MockServerWebExchange ex2 = MockServerWebExchange.from(req2);
        filter.filter(ex2, chain).block();

        assertEquals(2, chainCalls.get());
        assertNull(ex2.getResponse().getStatusCode());
    }

    @Test
    void clientKey_prefersFirstForwardedForValue() throws Exception {
        Method method = IpRateLimitGatewayFilter.class.getDeclaredMethod("clientKey", ServerWebExchange.class);
        method.setAccessible(true);

        MockServerHttpRequest request = MockServerHttpRequest.get("/api/menu")
                .header("X-Forwarded-For", "1.2.3.4, 8.8.8.8")
                .remoteAddress(new InetSocketAddress("127.0.0.1", 12345))
                .build();
        MockServerWebExchange exchange = MockServerWebExchange.from(request);

        String key = (String) method.invoke(null, exchange);
        assertEquals("1.2.3.4", key);
    }

    @Test
    void getOrder_runsAfterCorsLayer() {
        IpRateLimitGatewayFilter filter = new IpRateLimitGatewayFilter();
        assertTrue(filter.getOrder() > Ordered.HIGHEST_PRECEDENCE);
    }
}
