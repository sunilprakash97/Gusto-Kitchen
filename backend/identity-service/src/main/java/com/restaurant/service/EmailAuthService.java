package com.restaurant.service;

import com.restaurant.domain.UserProfile;
import com.restaurant.domain.UserRole;
import com.restaurant.dto.EmailLoginRequest;
import com.restaurant.dto.EmailLoginResponse;
import com.restaurant.dto.RegisterRequest;
import com.restaurant.repository.UserProfileRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.server.ResponseStatusException;
import lombok.RequiredArgsConstructor;

import java.util.Locale;

@Service
@RequiredArgsConstructor
public class EmailAuthService {

    private final UserProfileRepository profileRepository;
    private final BCryptPasswordEncoder bcrypt = new BCryptPasswordEncoder();

    public void register(RegisterRequest req) {
        String email = req.email().trim().toLowerCase(Locale.ROOT);
        var existing = profileRepository.findById(email);
        if (existing.isPresent()) {
            var doc = existing.get();
            if (StringUtils.hasText(doc.getPasswordHash())) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "An account with this email already exists.");
            }
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "This email is linked to Google sign-in. Use Google to sign in.");
        }
        var doc = new UserProfile();
        doc.setEmail(email);
        doc.setDisplayName(req.displayName() != null ? req.displayName().trim() : "");
        doc.setPasswordHash(bcrypt.encode(req.password()));
        doc.setRole(UserRole.CUSTOMER.name());
        profileRepository.save(doc);
    }

    public EmailLoginResponse verifyEmailLogin(EmailLoginRequest req) {
        String email = req.email().trim().toLowerCase(Locale.ROOT);
        var doc = profileRepository
                .findById(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email or password."));
        if (!StringUtils.hasText(doc.getPasswordHash())) {
            throw new ResponseStatusException(
                    HttpStatus.UNAUTHORIZED, "This account uses Google sign-in. Continue with Google.");
        }
        if (!bcrypt.matches(req.password(), doc.getPasswordHash())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email or password.");
        }
        String role = doc.getRole();
        if (!StringUtils.hasText(role)) {
            role = UserRole.CUSTOMER.name();
        }
        return new EmailLoginResponse(
                email, doc.getDisplayName() == null ? "" : doc.getDisplayName(), role);
    }
}
