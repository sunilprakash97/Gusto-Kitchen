package com.restaurant.menu.service;

import jakarta.annotation.PostConstruct;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.server.ResponseStatusException;

import java.util.Arrays;
import java.util.Locale;
import java.util.Set;
import java.util.stream.Collectors;

import static org.springframework.http.HttpStatus.FORBIDDEN;

@Service
@Slf4j
public class MenuStaffAuthService {

    @Value("${restaurant.staff.emails:}")
    private String staffRaw;

    @Value("${restaurant.admin.emails:}")
    private String adminRaw;

    @Value("${restaurant.staff.credentials-email:}")
    private String credentialsEmail;

    private Set<String> staffEmailsLowercase;
    private Set<String> adminEmailsLowercase;
    private String credentialsIdentityLowercase;

    @PostConstruct
    void init() {
        staffEmailsLowercase = emailSet(staffRaw);
        adminEmailsLowercase = emailSet(adminRaw);
        credentialsIdentityLowercase = StringUtils.hasText(credentialsEmail)
                ? credentialsEmail.trim().toLowerCase(Locale.ROOT)
                : "";
        log.info(
                "Menu staff API: {} staff email(s), {} admin email(s); synthetic credentials identity {}.",
                staffEmailsLowercase.size(),
                adminEmailsLowercase.size(),
                StringUtils.hasText(credentialsIdentityLowercase) ? "on" : "off");
    }

    private static Set<String> emailSet(String raw) {
        return Arrays.stream(raw.split(","))
                .map(String::trim)
                .filter(StringUtils::hasText)
                .map(s -> s.toLowerCase(Locale.ROOT))
                .collect(Collectors.toSet());
    }

    public void assertStaffEmail(String email) {
        if (!StringUtils.hasText(email)) {
            throw new ResponseStatusException(FORBIDDEN, "Staff access required");
        }
        String n = email.trim().toLowerCase(Locale.ROOT);
        if (StringUtils.hasText(credentialsIdentityLowercase) && n.equals(credentialsIdentityLowercase)) {
            return;
        }
        if (staffEmailsLowercase.contains(n)) {
            return;
        }
        if (adminEmailsLowercase.contains(n)) {
            return;
        }
        throw new ResponseStatusException(FORBIDDEN, "Staff access required");
    }
}
