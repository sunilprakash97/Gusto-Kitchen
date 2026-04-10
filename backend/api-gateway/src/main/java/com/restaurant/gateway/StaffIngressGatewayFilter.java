package com.restaurant.gateway;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.cloud.gateway.filter.GlobalFilter;
import org.springframework.core.Ordered;
import org.springframework.http.HttpStatus;
import org.springframework.http.server.reactive.ServerHttpRequest;
import org.springframework.stereotype.Component;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.util.StringUtils;
import org.springframework.web.server.ServerWebExchange;
import org.springframework.web.util.UriComponentsBuilder;
import reactor.core.publisher.Mono;

import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Locale;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.regex.Pattern;

@Component
public class StaffIngressGatewayFilter implements GlobalFilter, Ordered {

    private static final Pattern EMAIL_LIKE =
            Pattern.compile("^[\\w.!#$%&'*+/=?^`{|}~-]+@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)*$");

    private static final AtomicBoolean WARNED_INSECURE = new AtomicBoolean();

    @Value("${gateway.staff-ingress-secret:}")
    private String staffIngressSecret;

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, GatewayFilterChain chain) {
        String path = exchange.getRequest().getURI().getPath();
        if (!path.equals("/api/staff") && !path.startsWith("/api/staff/")) {
            return chain.filter(exchange);
        }

        String secret = staffIngressSecret != null ? staffIngressSecret.trim() : "";
        if (secret.isEmpty()) {
            if (WARNED_INSECURE.compareAndSet(false, true)) {
                org.slf4j.LoggerFactory.getLogger(StaffIngressGatewayFilter.class)
                        .warn(
                                "gateway.staff-ingress-secret is unset — /api/staff/* accepts email= from clients (insecure). "
                                        + "Set GATEWAY_STAFF_INGRESS_SECRET and use the Next.js /api/staff BFF.");
            }
            return chain.filter(exchange);
        }

        String incomingSecret = exchange.getRequest().getHeaders().getFirst("X-Staff-Ingress-Secret");
        String actingEmail = exchange.getRequest().getHeaders().getFirst("X-Staff-Acting-Email");
        if (incomingSecret == null || !secret.equals(incomingSecret.trim())) {
            exchange.getResponse().setStatusCode(HttpStatus.UNAUTHORIZED);
            byte[] body = "{\"error\":\"Staff ingress denied\"}".getBytes(StandardCharsets.UTF_8);
            return exchange.getResponse()
                    .writeWith(Mono.just(exchange.getResponse().bufferFactory().wrap(body)));
        }
        if (actingEmail == null || actingEmail.isBlank()) {
            exchange.getResponse().setStatusCode(HttpStatus.BAD_REQUEST);
            byte[] body = "{\"error\":\"Missing staff identity\"}".getBytes(StandardCharsets.UTF_8);
            return exchange.getResponse()
                    .writeWith(Mono.just(exchange.getResponse().bufferFactory().wrap(body)));
        }
        String normalizedEmail = actingEmail.trim().toLowerCase(Locale.ROOT);
        if (normalizedEmail.length() > 320 || !EMAIL_LIKE.matcher(normalizedEmail).matches()) {
            exchange.getResponse().setStatusCode(HttpStatus.BAD_REQUEST);
            byte[] body = "{\"error\":\"Invalid staff email\"}".getBytes(StandardCharsets.UTF_8);
            return exchange.getResponse()
                    .writeWith(Mono.just(exchange.getResponse().bufferFactory().wrap(body)));
        }

        URI uri = exchange.getRequest().getURI();
        MultiValueMap<String, String> qp = UriComponentsBuilder.fromUri(uri).build().getQueryParams();
        LinkedMultiValueMap<String, String> out = new LinkedMultiValueMap<>();
        for (String key : qp.keySet()) {
            if ("email".equalsIgnoreCase(key)) {
                continue;
            }
            List<String> values = qp.get(key);
            if (values != null) {
                for (String v : values) {
                    if (StringUtils.hasText(v)) {
                        out.add(key, v);
                    }
                }
            }
        }
        out.set("email", normalizedEmail);

        URI newUri = UriComponentsBuilder.fromUri(uri).replaceQueryParams(out).build(true).toUri();

        ServerHttpRequest mutated = exchange.getRequest().mutate()
                .uri(newUri)
                .headers(h -> {
                    h.remove("X-Staff-Ingress-Secret");
                    h.remove("X-Staff-Acting-Email");
                })
                .build();

        return chain.filter(exchange.mutate().request(mutated).build());
    }

    @Override
    public int getOrder() {
        return Ordered.HIGHEST_PRECEDENCE + 50;
    }
}
