package com.restaurant.service;

import com.restaurant.domain.UserProfile;
import com.restaurant.domain.UserRole;
import com.restaurant.dto.EmailLoginRequest;
import com.restaurant.dto.EmailLoginResponse;
import com.restaurant.dto.RegisterRequest;
import com.restaurant.repository.UserProfileRepository;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class EmailAuthServiceTest {

    @Test
    void register_savesNormalizedCustomerProfile() {
        UserProfileRepository repository = mock(UserProfileRepository.class);
        when(repository.findById("alice@example.com")).thenReturn(Optional.empty());
        when(repository.save(any(UserProfile.class))).thenAnswer(inv -> inv.getArgument(0));

        EmailAuthService service = new EmailAuthService(repository);
        service.register(new RegisterRequest(" Alice@Example.Com ", "password123", " Alice "));

        verify(repository).save(any(UserProfile.class));
    }

    @Test
    void register_throwsConflictWhenPasswordAccountExists() {
        UserProfile existing = new UserProfile();
        existing.setEmail("alice@example.com");
        existing.setPasswordHash("hashed");

        UserProfileRepository repository = mock(UserProfileRepository.class);
        when(repository.findById("alice@example.com")).thenReturn(Optional.of(existing));

        EmailAuthService service = new EmailAuthService(repository);
        assertThrows(ResponseStatusException.class, () ->
                service.register(new RegisterRequest("alice@example.com", "password123", "Alice"))
        );
    }

    @Test
    void verifyEmailLogin_returnsDefaultCustomerRoleWhenMissing() {
        UserProfile existing = new UserProfile();
        existing.setEmail("alice@example.com");
        existing.setDisplayName("Alice");
        existing.setRole("");
        existing.setPasswordHash(new org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder().encode("password123"));

        UserProfileRepository repository = mock(UserProfileRepository.class);
        when(repository.findById("alice@example.com")).thenReturn(Optional.of(existing));

        EmailAuthService service = new EmailAuthService(repository);
        EmailLoginResponse response = service.verifyEmailLogin(new EmailLoginRequest("ALICE@EXAMPLE.COM", "password123"));

        assertEquals("alice@example.com", response.email());
        assertEquals("Alice", response.displayName());
        assertEquals(UserRole.CUSTOMER.name(), response.role());
    }
}
