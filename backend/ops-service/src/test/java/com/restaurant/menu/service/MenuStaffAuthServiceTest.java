package com.restaurant.menu.service;

import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertThrows;

class MenuStaffAuthServiceTest {

    @Test
    void assertStaffEmail_allowsConfiguredStaffAdminAndCredentialsIdentity() {
        MenuStaffAuthService service = buildService(
                "staff1@example.com, staff2@example.com",
                "admin@example.com",
                "gusto-admin@local"
        );

        assertDoesNotThrow(() -> service.assertStaffEmail("STAFF1@EXAMPLE.COM"));
        assertDoesNotThrow(() -> service.assertStaffEmail("admin@example.com"));
        assertDoesNotThrow(() -> service.assertStaffEmail("  gusto-admin@local  "));
    }

    @Test
    void assertStaffEmail_rejectsUnknownOrBlankEmails() {
        MenuStaffAuthService service = buildService(
                "staff@example.com",
                "admin@example.com",
                "gusto-admin@local"
        );

        assertThrows(ResponseStatusException.class, () -> service.assertStaffEmail("customer@example.com"));
        assertThrows(ResponseStatusException.class, () -> service.assertStaffEmail(" "));
        assertThrows(ResponseStatusException.class, () -> service.assertStaffEmail(null));
    }

    private MenuStaffAuthService buildService(String staffRaw, String adminRaw, String credentialsEmail) {
        MenuStaffAuthService service = new MenuStaffAuthService();
        ReflectionTestUtils.setField(service, "staffRaw", staffRaw);
        ReflectionTestUtils.setField(service, "adminRaw", adminRaw);
        ReflectionTestUtils.setField(service, "credentialsEmail", credentialsEmail);
        service.init();
        return service;
    }
}
