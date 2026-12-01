package com.elingo.auth.controller;

import com.elingo.auth.dto.request.AuthenticationRequest;
import com.elingo.auth.dto.request.GoogleAuthRequest;
import com.elingo.auth.dto.request.RegisterRequest;
import com.elingo.auth.dto.request.ResendVerificationOtpRequest;
import com.elingo.auth.dto.request.ResetPasswordRequest;
import com.elingo.auth.dto.request.SendResetPasswordOtpRequest;
import com.elingo.auth.dto.request.VerifyAccountRequest;

import com.elingo.auth.dto.response.AuthenticationResponse;
import com.elingo.auth.dto.response.LoginResult;
import com.elingo.auth.service.AuthService;
import com.elingo.common.dto.ApiResponse;
import com.elingo.common.service.RateLimiterService;
import com.elingo.common.enums.RateLimitRule;
import com.elingo.user.dto.response.UserMeResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CookieValue;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/auth")
@RequiredArgsConstructor
@Tag(name = "Authentication Controller")
public class AuthenticationController {

    private final AuthService authService;
    private final RateLimiterService limiter;

    @PostMapping("/signup")
    @Operation(summary = "Sign up new user account")
    public ApiResponse<UserMeResponse> signUp(@RequestBody @Valid RegisterRequest registerRequest) {
        return ApiResponse.<UserMeResponse>builder()
                .success(true)
                .data(authService.register(registerRequest))
                .build();
    }

    @PostMapping("/login")
    @Operation(summary = "Sign in with username/email and password")
    public ResponseEntity<ApiResponse<AuthenticationResponse>> login(
            @RequestBody @Valid AuthenticationRequest authenticationRequest) {
        // username hoặc email, tổng 10 lần/10 phút (chấp nhận được)
        limiter.check(RateLimitRule.LOGIN_USERNAME, authenticationRequest.username());

        LoginResult loginResult = authService.login(authenticationRequest);
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, loginResult.refreshCookie().toString())
                .body(ApiResponse.<AuthenticationResponse>builder()
                        .success(true)
                        .data(loginResult.response())
                        .build());
    }

    @PostMapping("/refresh")
    @Operation(summary = "Refresh access token using HTTP-only refresh token cookie")
    public ResponseEntity<ApiResponse<AuthenticationResponse>> refreshToken(
            @CookieValue(name = "refresh_token", required = false) String refreshToken) {
        LoginResult loginResult = authService.refreshToken(refreshToken);
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, loginResult.refreshCookie().toString())
                .body(ApiResponse.<AuthenticationResponse>builder()
                        .success(true)
                        .data(loginResult.response())
                        .build());
    }

    @PostMapping("/logout")
    @Operation(summary = "Log out user and clear refresh token cookie")
    public ResponseEntity<ApiResponse<Void>> logout(
            @CookieValue(name = "refresh_token", required = false) String refreshToken) {
        ResponseCookie clearCookie = authService.logout(refreshToken);
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, clearCookie.toString())
                .body(ApiResponse.<Void>builder()
                        .success(true)
                        .build());
    }

    @PostMapping("/google")
    @Operation(summary = "Sign in or sign up with Google OAuth")
    public ResponseEntity<ApiResponse<AuthenticationResponse>> authenticateWithGoogle(
            @RequestBody @Valid GoogleAuthRequest request) {
        LoginResult loginResult = authService.authenticateWithGoogle(request);
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, loginResult.refreshCookie().toString())
                .body(ApiResponse.<AuthenticationResponse>builder()
                        .success(true)
                        .data(loginResult.response())
                        .build());
    }

    @PostMapping("/password-reset/otp")
    @Operation(summary = "Send OTP for reset password via email")
    public ApiResponse<Void> sendResetPasswordOtp(
            @Valid @RequestBody SendResetPasswordOtpRequest request) {
        limiter.check(RateLimitRule.OTP_SEND_EMAIL, request.email());

        authService.sendResetPasswordOtp(request);
        return ApiResponse.<Void>builder()
                .success(true)
                .build();
    }

    @PostMapping("/password-reset")
    @Operation(summary = "Reset password with OTP")
    public ApiResponse<Void> resetPassword(
            @Valid @RequestBody ResetPasswordRequest request) {
        limiter.check(RateLimitRule.OTP_RESET_EMAIL, request.email());

        authService.resetPassword(request);
        return ApiResponse.<Void>builder()
                .success(true)
                .build();
    }

    @PostMapping("/account-verifications")
    @Operation(summary = "Verify account email using 6-digit OTP code")
    public ApiResponse<Void> verifyAccount(
            @Valid @RequestBody VerifyAccountRequest request) {
        limiter.check(RateLimitRule.OTP_VERIFY_EMAIL, request.email());

        authService.verifyAccount(request);
        return ApiResponse.<Void>builder()
                .success(true)
                .build();
    }

    @PostMapping("/account-verifications/otp")
    @Operation(summary = "Resend verification OTP email for unverified account")
    public ApiResponse<Void> resendVerificationOtp(
            @Valid @RequestBody ResendVerificationOtpRequest request) {
        limiter.check(RateLimitRule.OTP_SEND_EMAIL, request.email());

        authService.resendVerificationOtp(request);
        return ApiResponse.<Void>builder()
                .success(true)
                .build();
    }
}
