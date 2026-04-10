package com.restaurant.gateway;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.env.Environment;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.reactive.CorsWebFilter;
import org.springframework.web.cors.reactive.UrlBasedCorsConfigurationSource;

import java.util.Arrays;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

@Configuration
public class GatewayCorsConfig {

    private static final List<String> ALLOWED_METHODS =
            List.of("GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS");

    @Bean
    public CorsWebFilter gatewayCorsWebFilter(GatewayCorsProperties props, Environment env) {
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowCredentials(true);
        config.setMaxAge(props.getMaxAgeSeconds());
        config.setAllowedMethods(ALLOWED_METHODS);
        config.setAllowedHeaders(List.of("*"));
        config.setExposedHeaders(List.of("Authorization", "Set-Cookie"));

        addCommaSeparatedOrigins(config, props.getAllowedOrigins());

        
        addOriginFromEnvProperty(config, env, "AUTH_URL");
        addOriginFromEnvProperty(config, env, "NEXTAUTH_URL");

        
        config.addAllowedOriginPattern("http://localhost:*");
        config.addAllowedOriginPattern("http://127.0.0.1:*");
        config.addAllowedOriginPattern("http://[::1]:*");
        config.addAllowedOriginPattern("https://localhost:*");
        config.addAllowedOriginPattern("https://127.0.0.1:*");
        config.addAllowedOriginPattern("https://[::1]:*");

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return new CorsWebFilter(source);
    }

    
    private static void addOriginFromEnvProperty(CorsConfiguration config, Environment env, String property) {
        String raw = env.getProperty(property);
        if (raw == null) {
            return;
        }
        String origin = raw.trim();
        while (origin.endsWith("/")) {
            origin = origin.substring(0, origin.length() - 1);
        }
        if (!origin.isEmpty()) {
            config.addAllowedOriginPattern(origin);
        }
    }

    
    private static void addCommaSeparatedOrigins(CorsConfiguration config, String raw) {
        if (raw == null || raw.isBlank()) {
            return;
        }
        Set<String> unique = new LinkedHashSet<>();
        Arrays.stream(raw.split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .forEach(unique::add);
        unique.forEach(config::addAllowedOriginPattern);
    }
}
