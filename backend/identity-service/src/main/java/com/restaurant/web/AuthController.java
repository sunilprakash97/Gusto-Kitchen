package com.restaurant.web;

import com.restaurant.dto.EmailLoginRequest;
import com.restaurant.dto.EmailLoginResponse;
import com.restaurant.dto.RegisterRequest;
import com.restaurant.service.EmailAuthService;
import jakarta.validation.Valid;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import lombok.RequiredArgsConstructor;

@Validated
@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final EmailAuthService emailAuthService;

    @PostMapping("/register")
    public void register(@Valid @RequestBody RegisterRequest body) {
        emailAuthService.register(body);
    }

    @PostMapping("/email-login")
    public EmailLoginResponse emailLogin(@Valid @RequestBody EmailLoginRequest body) {
        return emailAuthService.verifyEmailLogin(body);
    }
}
