package com.restaurant.gateway;

import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.cloud.gateway.filter.GlobalFilter;
import org.springframework.core.Ordered;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.concurrent.atomic.AtomicInteger;

@Component
public class IpRateLimitGatewayFilter implements GlobalFilter, Ordered {

    @Value("${gateway.rate-limit.requests-per-minute:300}")
    private int maxPerMinute;

    private final Cache<String, AtomicInteger> windowCounts =
            Caffeine.newBuilder().maximumSize(100_000).expireAfterWrite(Duration.ofMinutes(2)).build();

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, GatewayFilterChain chain) {
        if (maxPerMinute <= 0) {
            return chain.filter(exchange);
        }
        
        if (exchange.getRequest().getMethod() == HttpMethod.OPTIONS) {
            return chain.filter(exchange);
        }
        long window = System.currentTimeMillis() / 60_000L;
        String key = clientKey(exchange) + ":" + window;
        AtomicInteger ctr = windowCounts.get(key, k -> new AtomicInteger(0));
        if (ctr.incrementAndGet() > maxPerMinute) {
            exchange.getResponse().setStatusCode(HttpStatus.TOO_MANY_REQUESTS);
            exchange.getResponse().getHeaders().setContentType(MediaType.APPLICATION_JSON);
            byte[] body = "{\"error\":\"Too many requests. Try again shortly.\"}"
                    .getBytes(StandardCharsets.UTF_8);
            return exchange.getResponse()
                    .writeWith(Mono.just(exchange.getResponse().bufferFactory().wrap(body)));
        }
        return chain.filter(exchange);
    }

    private static String clientKey(ServerWebExchange exchange) {
        String xff = exchange.getRequest().getHeaders().getFirst("X-Forwarded-For");
        if (xff != null && !xff.isBlank()) {
            String first = xff.split(",")[0].trim();
            if (!first.isEmpty()) {
                return first;
            }
        }
        var addr = exchange.getRequest().getRemoteAddress();
        return addr != null && addr.getAddress() != null
                ? addr.getAddress().getHostAddress()
                : "unknown";
    }

    @Override
    public int getOrder() {
        
        return Ordered.HIGHEST_PRECEDENCE + 50;
    }
}
