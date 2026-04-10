package com.restaurant.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import lombok.RequiredArgsConstructor;

import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@Slf4j
@RequiredArgsConstructor
public class IdentityDisplayNameClient {

    private final RestClient identityServiceRestClient;

    public Map<String, String> displayNamesByEmail(Set<String> emailsLowercase) {
        if (emailsLowercase == null || emailsLowercase.isEmpty()) {
            return Map.of();
        }
        List<String> body = emailsLowercase.stream()
                .map(e -> e == null ? "" : e.trim().toLowerCase(Locale.ROOT))
                .filter(s -> !s.isBlank())
                .distinct()
                .collect(Collectors.toList());
        if (body.isEmpty()) {
            return Map.of();
        }
        try {
            Map<String, String> map = identityServiceRestClient
                    .post()
                    .uri("/api/internal/profiles/display-names")
                    .body(body)
                    .retrieve()
                    .body(new ParameterizedTypeReference<Map<String, String>>() {});
            return map != null ? map : Map.of();
        } catch (Exception e) {
            log.warn("Identity display-name lookup failed ({} emails); using order payloads only", body.size(), e);
            return new HashMap<>();
        }
    }
}
