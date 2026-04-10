package com.restaurant.service;

import com.restaurant.domain.UserProfile;
import com.restaurant.dto.ProfileResponse;
import com.restaurant.dto.UpdateProfileRequest;
import com.restaurant.repository.UserProfileRepository;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import lombok.RequiredArgsConstructor;

import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

import static org.springframework.http.HttpStatus.BAD_REQUEST;

@Service
@RequiredArgsConstructor
public class ProfileService {

    private final UserProfileRepository profileRepository;

    public ProfileResponse getByEmail(String email) {
        if (email == null || email.isBlank()) {
            throw new ResponseStatusException(BAD_REQUEST, "Email is required");
        }
        var normalized = email.trim().toLowerCase();
        return profileRepository
                .findById(normalized)
                .map(this::toResponse)
                .orElse(new ProfileResponse(normalized, "", "", "", "", "", "", "", ""));
    }

    public ProfileResponse upsert(UpdateProfileRequest req) {
        if (req == null || req.email() == null || req.email().isBlank()) {
            throw new ResponseStatusException(BAD_REQUEST, "Email is required");
        }
        String normalized = req.email().trim().toLowerCase();
        var doc = profileRepository.findById(normalized).orElse(new UserProfile());
        doc.setEmail(normalized);
        doc.setDisplayName(nullToEmpty(req.displayName()));
        doc.setPhone(nullToEmpty(req.phone()));
        doc.setDefaultAddressLine1(nullToEmpty(req.defaultAddressLine1()));
        doc.setDefaultAddressLine2(nullToEmpty(req.defaultAddressLine2()));
        doc.setDefaultCity(nullToEmpty(req.defaultCity()));
        doc.setDefaultRegion(nullToEmpty(req.defaultRegion()));
        doc.setDefaultPostalCode(nullToEmpty(req.defaultPostalCode()));
        doc.setDefaultCountry(nullToEmpty(req.defaultCountry()));
        profileRepository.save(doc);
        return toResponse(doc);
    }

    public void assertEmailMatches(String pathEmail, String bodyEmail) {
        if (!pathEmail.trim().equalsIgnoreCase(bodyEmail.trim())) {
            throw new ResponseStatusException(BAD_REQUEST, "Profile email must match logged-in user");
        }
    }

    
    public Map<String, String> displayNamesForEmails(Collection<String> emailsNormalized) {
        if (emailsNormalized == null || emailsNormalized.isEmpty()) {
            return Map.of();
        }
        List<String> ids = emailsNormalized.stream()
                .filter(s -> s != null && !s.isBlank())
                .map(s -> s.trim().toLowerCase(Locale.ROOT))
                .distinct()
                .toList();
        if (ids.isEmpty()) {
            return Map.of();
        }
        Map<String, String> out = new HashMap<>();
        profileRepository.findAllById(ids).forEach(d -> {
            String key = d.getEmail().toLowerCase(Locale.ROOT);
            out.put(key, nz(d.getDisplayName()));
        });
        return out;
    }

    private ProfileResponse toResponse(UserProfile d) {
        return new ProfileResponse(
                d.getEmail(),
                nz(d.getDisplayName()),
                nz(d.getPhone()),
                nz(d.getDefaultAddressLine1()),
                nz(d.getDefaultAddressLine2()),
                nz(d.getDefaultCity()),
                nz(d.getDefaultRegion()),
                nz(d.getDefaultPostalCode()),
                nz(d.getDefaultCountry()));
    }

    private static String nz(String s) {
        return s == null ? "" : s;
    }

    private static String nullToEmpty(String s) {
        return s == null ? "" : s.trim();
    }
}
