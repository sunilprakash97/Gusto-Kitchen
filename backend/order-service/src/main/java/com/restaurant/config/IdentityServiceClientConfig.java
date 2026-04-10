package com.restaurant.config;

import com.restaurant.security.InternalJwtService;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.web.client.RestClient;
import org.slf4j.MDC;

import java.net.http.HttpClient;
import java.time.Duration;

@Configuration
public class IdentityServiceClientConfig {

    @Bean
    public RestClient identityServiceRestClient(
            @Value("${IDENTITY_SERVICE_URI:http://127.0.0.1:8090}") String baseUrl,
            @Value("${internal.auth.token-ttl-seconds:300}") long tokenTtlSeconds,
            @Value("${spring.application.name:order-service}") String appName,
            InternalJwtService internalJwtService) {
        HttpClient httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(2))
                .build();
        JdkClientHttpRequestFactory requestFactory = new JdkClientHttpRequestFactory(httpClient);
        requestFactory.setReadTimeout(Duration.ofSeconds(3));
        return RestClient.builder()
                .baseUrl(baseUrl)
                .requestFactory(requestFactory)
                .requestInterceptor((request, body, execution) -> {
                    request.getHeaders().setBearerAuth(
                            internalJwtService.issue(appName, "identity-service", tokenTtlSeconds));
                    String correlationId = MDC.get(CorrelationIdFilter.CORRELATION_ID_MDC_KEY);
                    if (correlationId != null && !correlationId.isBlank()) {
                        request.getHeaders().set(CorrelationIdFilter.CORRELATION_ID_HEADER, correlationId);
                    }
                    return execution.execute(request, body);
                })
                .build();
    }
}
