package com.restaurant.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;

@Component
public class InternalJwtService {

    private final SecretKey secretKey;
    private final String issuer;

    public InternalJwtService(
            @Value("${internal.auth.jwt-secret:dev-only-internal-jwt-secret-change-me}") String rawSecret,
            @Value("${internal.auth.issuer:restaurant-internal}") String issuer) {
        this.secretKey = parseSecret(rawSecret);
        this.issuer = issuer;
    }

    public Claims verify(String token, String expectedAudience) {
        Claims claims = Jwts.parser()
                .verifyWith(secretKey)
                .build()
                .parseSignedClaims(token)
                .getPayload();
        if (!issuer.equals(claims.getIssuer())) {
            throw new IllegalArgumentException("Invalid token issuer");
        }
        if (claims.getAudience() == null || !claims.getAudience().contains(expectedAudience)) {
            throw new IllegalArgumentException("Token audience mismatch");
        }
        return claims;
    }

    private static SecretKey parseSecret(String rawSecret) {
        try {
            return Keys.hmacShaKeyFor(Decoders.BASE64.decode(rawSecret));
        } catch (Exception ignored) {
            byte[] bytes = rawSecret.getBytes(StandardCharsets.UTF_8);
            if (bytes.length < 32) {
                byte[] padded = new byte[32];
                System.arraycopy(bytes, 0, padded, 0, bytes.length);
                for (int i = bytes.length; i < padded.length; i++) {
                    padded[i] = (byte) 'x';
                }
                return Keys.hmacShaKeyFor(padded);
            }
            return Keys.hmacShaKeyFor(bytes);
        }
    }
}
