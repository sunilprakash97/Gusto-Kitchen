package com.restaurant.config;

import com.restaurant.security.InternalJwtService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

@Component
@RequiredArgsConstructor
public class InternalAuthInterceptor implements HandlerInterceptor {

    private final InternalJwtService internalJwtService;

    @Value("${internal.auth.enabled:true}")
    private boolean enabled;

    @Value("${spring.application.name:identity-service}")
    private String expectedAudience;

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
        if (!enabled || !request.getRequestURI().startsWith("/api/internal/")) {
            return true;
        }
        String auth = request.getHeader("Authorization");
        if (auth == null || !auth.startsWith("Bearer ")) {
            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            return false;
        }
        try {
            internalJwtService.verify(auth.substring("Bearer ".length()), expectedAudience);
            return true;
        } catch (Exception ex) {
            response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            return false;
        }
    }
}
