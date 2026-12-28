package com.elingo.auth;

import com.elingo.BaseIntegrationTest;
import com.elingo.auth.dto.request.AuthenticationRequest;
import com.elingo.auth.dto.request.GoogleAuthRequest;
import com.elingo.auth.dto.request.RegisterRequest;
import com.elingo.auth.dto.request.ResendVerificationOtpRequest;
import com.elingo.auth.dto.request.ResetPasswordRequest;
import com.elingo.auth.dto.request.SendResetPasswordOtpRequest;
import com.elingo.auth.dto.request.VerifyAccountRequest;
import com.elingo.auth.entity.RefreshToken;
import com.elingo.auth.repository.RefreshTokenRepository;
import com.elingo.auth.service.GoogleTokenVerifierService;
import com.elingo.auth.service.JwtService;
import com.elingo.common.enums.EmailTemplateName;
import com.elingo.common.enums.OtpType;
import com.elingo.common.exception.AppError;
import com.elingo.common.exception.AppException;
import com.elingo.common.service.EmailService;
import com.elingo.common.service.OtpService;
import com.elingo.common.service.RateLimiterService;
import com.elingo.user.entity.Role;
import com.elingo.user.entity.User;
import com.elingo.user.repository.UserRepository;
import com.google.api.client.googleapis.auth.oauth2.GoogleIdToken;
import jakarta.persistence.EntityManager;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import tools.jackson.databind.ObjectMapper;

import java.time.LocalDateTime;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.cookie;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

public class AuthIntegrationTest extends BaseIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private RefreshTokenRepository refreshTokenRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtService jwtService;

    @Autowired
    private EntityManager entityManager;

    @MockitoBean
    private EmailService emailService;

    @MockitoBean
    private OtpService otpService;

    @MockitoBean
    private RateLimiterService rateLimiterService;

    @MockitoBean
    private GoogleTokenVerifierService googleTokenVerifierService;

    private static final String RAW_PASSWORD = "Password123@";
    private static final String OTP_CODE = "123456";

    @BeforeEach
    void setUpMocks() {
        Mockito.reset(emailService, otpService, rateLimiterService, googleTokenVerifierService);
        Mockito.when(otpService.generateAndSaveOtp(any(OtpType.class), anyString())).thenReturn(OTP_CODE);
    }

    private User persistUser(String username, String email, boolean active, boolean verified) {
        return userRepository.save(User.builder()
                .username(username)
                .email(email)
                .passwordHash(passwordEncoder.encode(RAW_PASSWORD))
                .fullName("Auth Test User")
                .role(Role.USER)
                .isActive(active)
                .isVerified(verified)
                .build());
    }

    private RefreshToken persistRefreshToken(User user, String tokenId, boolean revoked, LocalDateTime expiresAt) {
        return refreshTokenRepository.save(RefreshToken.builder()
                .userId(user.getId())
                .tokenId(tokenId)
                .revoked(revoked)
                .expiresAt(expiresAt)
                .build());
    }

    @Nested
    @DisplayName("POST /auth/signup")
    class SignUpTests {

        @Test
        @DisplayName("Sign up: Success persists unverified user and sends OTP")
        void testSignUp_Success() throws Exception {
            RegisterRequest request = new RegisterRequest(
                    "newlearner",
                    "new_learner@elingo.test",
                    "New Learner",
                    RAW_PASSWORD
            );

            mockMvc.perform(post("/auth/signup")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(request)))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.username").value("newlearner"))
                    .andExpect(jsonPath("$.data.email").value("new_learner@elingo.test"));

            entityManager.flush();
            entityManager.clear();

            User saved = userRepository.findByUsername("newlearner").orElseThrow();
            assertThat(saved.getIsVerified()).isFalse();
            assertThat(passwordEncoder.matches(RAW_PASSWORD, saved.getPasswordHash())).isTrue();

            Mockito.verify(emailService).sendEmail(
                    eq("new_learner@elingo.test"),
                    eq("newlearner"),
                    eq(EmailTemplateName.SEND_OTP),
                    eq(OTP_CODE),
                    anyString()
            );
        }

        @Test
        @DisplayName("Sign up: Fail when username already exists")
        void testSignUp_FailDuplicateUsername() throws Exception {
            persistUser("dupuser", "first@elingo.test", true, true);

            RegisterRequest request = new RegisterRequest(
                    "dupuser",
                    "second@elingo.test",
                    "Duplicate User",
                    RAW_PASSWORD
            );

            mockMvc.perform(post("/auth/signup")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(request)))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("USERNAME_EXISTED"));
        }

        @Test
        @DisplayName("Sign up: Fail when email already exists")
        void testSignUp_FailDuplicateEmail() throws Exception {
            persistUser("userone", "dup@elingo.test", true, true);

            RegisterRequest request = new RegisterRequest(
                    "usertwo",
                    "dup@elingo.test",
                    "Duplicate Email",
                    RAW_PASSWORD
            );

            mockMvc.perform(post("/auth/signup")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(request)))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("EMAIL_EXISTED"));
        }

        @Test
        @DisplayName("Sign up: Fail on invalid DTO fields")
        void testSignUp_FailValidation() throws Exception {
            RegisterRequest request = new RegisterRequest(
                    "ab",
                    "not-an-email",
                    "",
                    "weak"
            );

            mockMvc.perform(post("/auth/signup")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(request)))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.success").value(false));
        }
    }

    @Nested
    @DisplayName("POST /auth/login")
    class LoginTests {

        @Test
        @DisplayName("Login: Success with username sets refresh cookie and persists RefreshToken")
        void testLogin_SuccessWithUsername() throws Exception {
            User user = persistUser("login_user", "login@elingo.test", true, true);
            AuthenticationRequest request = new AuthenticationRequest("login_user", RAW_PASSWORD);

            mockMvc.perform(post("/auth/login")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(request)))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.accessToken").isNotEmpty())
                    .andExpect(cookie().exists("refresh_token"))
                    .andExpect(cookie().httpOnly("refresh_token", true));

            entityManager.flush();
            entityManager.clear();

            assertThat(refreshTokenRepository.findAll())
                    .anyMatch(rt -> rt.getUserId().equals(user.getId()) && Boolean.FALSE.equals(rt.getRevoked()));
        }

        @Test
        @DisplayName("Login: Success with email")
        void testLogin_SuccessWithEmail() throws Exception {
            persistUser("email_login", "email_login@elingo.test", true, true);
            AuthenticationRequest request = new AuthenticationRequest("email_login@elingo.test", RAW_PASSWORD);

            mockMvc.perform(post("/auth/login")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(request)))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.accessToken").isNotEmpty());
        }

        @Test
        @DisplayName("Login: Fail with wrong password")
        void testLogin_FailWrongPassword() throws Exception {
            persistUser("wrong_pw_user", "wrong_pw@elingo.test", true, true);
            AuthenticationRequest request = new AuthenticationRequest("wrong_pw_user", "WrongPass999!");

            mockMvc.perform(post("/auth/login")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(request)))
                    .andExpect(status().isUnauthorized())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("INVALID_CREDENTIALS"));
        }

        @Test
        @DisplayName("Login: Fail when account is inactive")
        void testLogin_FailInactiveUser() throws Exception {
            persistUser("inactive_user", "inactive@elingo.test", false, true);
            AuthenticationRequest request = new AuthenticationRequest("inactive_user", RAW_PASSWORD);

            mockMvc.perform(post("/auth/login")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(request)))
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("USER_INACTIVE"));
        }

        @Test
        @DisplayName("Login: Fail when account is unverified and resend OTP")
        void testLogin_FailUnverifiedUser() throws Exception {
            persistUser("unverified_user", "unverified@elingo.test", true, false);
            AuthenticationRequest request = new AuthenticationRequest("unverified_user", RAW_PASSWORD);

            mockMvc.perform(post("/auth/login")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(request)))
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("USER_NOT_VERIFIED"));

            Mockito.verify(emailService).sendEmail(
                    eq("unverified@elingo.test"),
                    eq("unverified_user"),
                    eq(EmailTemplateName.SEND_OTP),
                    eq(OTP_CODE),
                    anyString()
            );
        }
    }

    @Nested
    @DisplayName("POST /auth/refresh and /auth/logout")
    class RefreshAndLogoutTests {

        @Test
        @DisplayName("Refresh token: Success rotates old token and issues new access token")
        void testRefreshToken_Success() throws Exception {
            User user = persistUser("refresh_user", "refresh@elingo.test", true, true);
            String tokenId = UUID.randomUUID().toString();
            persistRefreshToken(user, tokenId, false, LocalDateTime.now().plusDays(7));
            String refreshJwt = jwtService.generateRefreshToken(user.getId().toString(), tokenId);

            MvcResult result = mockMvc.perform(post("/auth/refresh")
                            .cookie(new Cookie("refresh_token", refreshJwt)))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.accessToken").isNotEmpty())
                    .andExpect(cookie().exists("refresh_token"))
                    .andReturn();

            assertThat(result.getResponse().getCookie("refresh_token").getValue()).isNotEqualTo(refreshJwt);

            entityManager.flush();
            entityManager.clear();

            RefreshToken oldToken = refreshTokenRepository.findByTokenId(tokenId).orElseThrow();
            assertThat(oldToken.getRevoked()).isTrue();
            assertThat(oldToken.getRevokedReason()).isEqualTo("ROTATED");
        }

        @Test
        @DisplayName("Refresh token: Fail when cookie is missing")
        void testRefreshToken_FailMissingCookie() throws Exception {
            mockMvc.perform(post("/auth/refresh"))
                    .andExpect(status().isUnauthorized())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("REFRESH_TOKEN_INVALID"));
        }

        @Test
        @DisplayName("Refresh token: Fail when token is already revoked")
        void testRefreshToken_FailRevoked() throws Exception {
            User user = persistUser("revoked_user", "revoked@elingo.test", true, true);
            String tokenId = UUID.randomUUID().toString();
            persistRefreshToken(user, tokenId, true, LocalDateTime.now().plusDays(7));
            String refreshJwt = jwtService.generateRefreshToken(user.getId().toString(), tokenId);

            mockMvc.perform(post("/auth/refresh")
                            .cookie(new Cookie("refresh_token", refreshJwt)))
                    .andExpect(status().isUnauthorized())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("REFRESH_TOKEN_INVALID"));
        }

        @Test
        @DisplayName("Refresh token: Fail when access token is sent instead of refresh token")
        void testRefreshToken_FailWrongTokenType() throws Exception {
            User user = persistUser("wrong_type_user", "wrongtype@elingo.test", true, true);
            String accessJwt = jwtService.generateAccessToken(user.getId().toString(), user.getRole().name());

            mockMvc.perform(post("/auth/refresh")
                            .cookie(new Cookie("refresh_token", accessJwt)))
                    .andExpect(status().isUnauthorized())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("REFRESH_TOKEN_INVALID"));
        }

        @Test
        @DisplayName("Logout: Success revokes refresh token and clears cookie")
        void testLogout_Success() throws Exception {
            User user = persistUser("logout_user", "logout@elingo.test", true, true);
            String tokenId = UUID.randomUUID().toString();
            persistRefreshToken(user, tokenId, false, LocalDateTime.now().plusDays(7));
            String refreshJwt = jwtService.generateRefreshToken(user.getId().toString(), tokenId);

            mockMvc.perform(post("/auth/logout")
                            .cookie(new Cookie("refresh_token", refreshJwt)))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(cookie().maxAge("refresh_token", 0));

            entityManager.flush();
            entityManager.clear();

            RefreshToken revoked = refreshTokenRepository.findByTokenId(tokenId).orElseThrow();
            assertThat(revoked.getRevoked()).isTrue();
            assertThat(revoked.getRevokedReason()).isEqualTo("LOGOUT");
        }
    }

    @Nested
    @DisplayName("POST /auth/google")
    class GoogleAuthTests {

        private GoogleIdToken.Payload createPayload(String sub, String email, String name) {
            GoogleIdToken.Payload payload = new GoogleIdToken.Payload();
            payload.setSubject(sub);
            payload.setEmail(email);
            payload.set("name", name);
            return payload;
        }

        @Test
        @DisplayName("Google auth: Success creates new verified user and sets cookie")
        void testGoogleAuth_SuccessNewUser() throws Exception {
            GoogleIdToken.Payload payload = createPayload("google-sub-123", "guser@elingo.test", "Google User");
            Mockito.when(googleTokenVerifierService.verify("valid-id-token")).thenReturn(payload);

            mockMvc.perform(post("/auth/google")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(new GoogleAuthRequest("valid-id-token"))))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.accessToken").isNotEmpty())
                    .andExpect(cookie().exists("refresh_token"));

            entityManager.flush();
            entityManager.clear();

            User created = userRepository.findByGoogleProviderId("google-sub-123").orElseThrow();
            assertThat(created.getEmail()).isEqualTo("guser@elingo.test");
            assertThat(created.getIsVerified()).isTrue();
        }

        @Test
        @DisplayName("Google auth: Success links existing unverified user by email")
        void testGoogleAuth_SuccessLinksExistingUnverifiedUser() throws Exception {
            persistUser("unlinked_user", "link@elingo.test", true, false);
            GoogleIdToken.Payload payload = createPayload("google-sub-456", "link@elingo.test", "Linked User");
            Mockito.when(googleTokenVerifierService.verify("link-token")).thenReturn(payload);

            mockMvc.perform(post("/auth/google")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(new GoogleAuthRequest("link-token"))))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true));

            entityManager.flush();
            entityManager.clear();

            User linked = userRepository.findByEmail("link@elingo.test").orElseThrow();
            assertThat(linked.getGoogleProviderId()).isEqualTo("google-sub-456");
            assertThat(linked.getIsVerified()).isTrue();
            assertThat(linked.getPasswordHash()).isNull();
        }

        @Test
        @DisplayName("Google auth: Fail when Google token is invalid")
        void testGoogleAuth_FailInvalidToken() throws Exception {
            Mockito.when(googleTokenVerifierService.verify("bad-token"))
                    .thenThrow(new AppException(AppError.GOOGLE_TOKEN_INVALID));

            mockMvc.perform(post("/auth/google")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(new GoogleAuthRequest("bad-token"))))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("GOOGLE_TOKEN_INVALID"));
        }
    }

    @Nested
    @DisplayName("Password Reset and Account Verification")
    class PasswordResetAndVerificationTests {

        @Test
        @DisplayName("Send reset password OTP: Success")
        void testSendResetPasswordOtp_Success() throws Exception {
            persistUser("reset_user", "reset@elingo.test", true, true);

            mockMvc.perform(post("/auth/password-reset/otp")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(new SendResetPasswordOtpRequest("reset@elingo.test"))))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true));

            Mockito.verify(emailService).sendEmail(
                    eq("reset@elingo.test"),
                    eq("reset_user"),
                    eq(EmailTemplateName.SEND_OTP),
                    eq(OTP_CODE),
                    anyString()
            );
        }

        @Test
        @DisplayName("Send reset password OTP: Fail when email not found")
        void testSendResetPasswordOtp_FailEmailNotFound() throws Exception {
            mockMvc.perform(post("/auth/password-reset/otp")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(new SendResetPasswordOtpRequest("missing@elingo.test"))))
                    .andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("EMAIL_NOT_EXISTED"));
        }

        @Test
        @DisplayName("Reset password: Success updates password and revokes refresh tokens")
        void testResetPassword_Success() throws Exception {
            User user = persistUser("pw_reset_user", "pwreset@elingo.test", true, true);
            String tokenId = UUID.randomUUID().toString();
            persistRefreshToken(user, tokenId, false, LocalDateTime.now().plusDays(7));

            String newPassword = "NewPassword123@";
            ResetPasswordRequest request = new ResetPasswordRequest("pwreset@elingo.test", OTP_CODE, newPassword);

            mockMvc.perform(post("/auth/password-reset")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(request)))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true));

            Mockito.verify(otpService).checkOtp(OtpType.RESET_PASSWORD, "pwreset@elingo.test", OTP_CODE);
            Mockito.verify(otpService).consumeOtp(OtpType.RESET_PASSWORD, "pwreset@elingo.test");

            entityManager.flush();
            entityManager.clear();

            User updated = userRepository.findById(user.getId()).orElseThrow();
            assertThat(passwordEncoder.matches(newPassword, updated.getPasswordHash())).isTrue();
            assertThat(updated.getPasswordChangedAt()).isNotNull();

            RefreshToken revoked = refreshTokenRepository.findByTokenId(tokenId).orElseThrow();
            assertThat(revoked.getRevoked()).isTrue();
            assertThat(revoked.getRevokedReason()).isEqualTo("PASSWORD_RESET");
        }

        @Test
        @DisplayName("Reset password: Fail when OTP is invalid")
        void testResetPassword_FailInvalidOtp() throws Exception {
            persistUser("pw_fail_user", "pwfail@elingo.test", true, true);
            Mockito.doThrow(new AppException(AppError.OTP_INVALID))
                    .when(otpService).checkOtp(OtpType.RESET_PASSWORD, "pwfail@elingo.test", "000000");

            ResetPasswordRequest request = new ResetPasswordRequest("pwfail@elingo.test", "000000", "NewPassword123@");

            mockMvc.perform(post("/auth/password-reset")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(request)))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("OTP_INVALID"));
        }

        @Test
        @DisplayName("Verify account: Success marks user verified")
        void testVerifyAccount_Success() throws Exception {
            User user = persistUser("verify_user", "verify@elingo.test", true, false);
            VerifyAccountRequest request = new VerifyAccountRequest("verify@elingo.test", OTP_CODE);

            mockMvc.perform(post("/auth/account-verifications")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(request)))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true));

            Mockito.verify(otpService).verifyOtp(OtpType.VERIFY_ACCOUNT, "verify@elingo.test", OTP_CODE);

            entityManager.flush();
            entityManager.clear();

            User verified = userRepository.findById(user.getId()).orElseThrow();
            assertThat(verified.getIsVerified()).isTrue();
        }

        @Test
        @DisplayName("Verify account: Fail when OTP is invalid")
        void testVerifyAccount_FailInvalidOtp() throws Exception {
            persistUser("verify_fail_user", "verifyfail@elingo.test", true, false);
            Mockito.doThrow(new AppException(AppError.OTP_INVALID))
                    .when(otpService).verifyOtp(OtpType.VERIFY_ACCOUNT, "verifyfail@elingo.test", "999999");

            VerifyAccountRequest request = new VerifyAccountRequest("verifyfail@elingo.test", "999999");

            mockMvc.perform(post("/auth/account-verifications")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(request)))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("OTP_INVALID"));
        }

        @Test
        @DisplayName("Resend verification OTP: Success for unverified user, no-op for verified user")
        void testResendVerificationOtp() throws Exception {
            persistUser("resend_unverified", "resend1@elingo.test", true, false);
            persistUser("resend_verified", "resend2@elingo.test", true, true);

            mockMvc.perform(post("/auth/account-verifications/otp")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(new ResendVerificationOtpRequest("resend1@elingo.test"))))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true));

            Mockito.verify(emailService, Mockito.times(1)).sendEmail(
                    eq("resend1@elingo.test"),
                    eq("resend_unverified"),
                    eq(EmailTemplateName.SEND_OTP),
                    eq(OTP_CODE),
                    anyString()
            );

            mockMvc.perform(post("/auth/account-verifications/otp")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(new ResendVerificationOtpRequest("resend2@elingo.test"))))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true));

            Mockito.verifyNoMoreInteractions(emailService);
        }
    }
}
