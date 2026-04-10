package com.restaurant.service;

import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.server.ResponseStatusException;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertThrows;

class StaffAuthServiceTest {

    @Test
    void assertStaffEmail_allowsConfiguredStaffAdminAndCredentialsIdentity() {
        StaffAuthService service = buildService(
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
        StaffAuthService service = buildService(
                "staff@example.com",
                "admin@example.com",
                "gusto-admin@local"
        );

        assertThrows(ResponseStatusException.class, () -> service.assertStaffEmail("customer@example.com"));
        assertThrows(ResponseStatusException.class, () -> service.assertStaffEmail(" "));
        assertThrows(ResponseStatusException.class, () -> service.assertStaffEmail(null));
    }

    private StaffAuthService buildService(String staffRaw, String adminRaw, String credentialsEmail) {
        StaffAuthService service = new StaffAuthService();
        ReflectionTestUtils.setField(service, "staffRaw", staffRaw);
        ReflectionTestUtils.setField(service, "adminRaw", adminRaw);
        ReflectionTestUtils.setField(service, "credentialsEmail", credentialsEmail);
        service.init();
        return service;
    }
}
