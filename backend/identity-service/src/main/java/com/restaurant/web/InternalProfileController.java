package com.restaurant.web;

import com.restaurant.service.ProfileService;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import lombok.RequiredArgsConstructor;

import java.util.List;
import java.util.Map;

import static org.springframework.http.HttpStatus.BAD_REQUEST;

@RestController
@RequestMapping("/api/internal/profiles")
@RequiredArgsConstructor
public class InternalProfileController {

    private static final int MAX_DISPLAY_NAME_BATCH = 500;

    private final ProfileService profileService;

    @PostMapping("/display-names")
    public Map<String, String> displayNames(@RequestBody(required = false) List<String> emails) {
        if (emails == null || emails.isEmpty()) {
            return Map.of();
        }
        if (emails.size() > MAX_DISPLAY_NAME_BATCH) {
            throw new ResponseStatusException(
                    BAD_REQUEST,
                    "At most " + MAX_DISPLAY_NAME_BATCH + " emails per request.");
        }
        return profileService.displayNamesForEmails(emails);
    }
}
