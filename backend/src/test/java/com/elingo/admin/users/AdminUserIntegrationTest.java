package com.elingo.admin.users;

import com.elingo.BaseIntegrationTest;
import com.elingo.admin.audit.entity.AdminAuditAction;
import com.elingo.admin.audit.entity.AdminAuditLog;
import com.elingo.admin.audit.entity.AdminAuditTargetType;
import com.elingo.admin.audit.repository.AdminAuditRepository;
import com.elingo.admin.users.dto.request.LockUserRequest;
import com.elingo.admin.users.dto.request.ResetUserPasswordRequest;
import com.elingo.auth.entity.RefreshToken;
import com.elingo.auth.repository.RefreshTokenRepository;
import com.elingo.auth.service.JwtService;
import com.elingo.common.service.EmailService;
import com.elingo.user.entity.Role;
import com.elingo.user.entity.User;
import com.elingo.user.repository.UserRepository;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import tools.jackson.databind.ObjectMapper;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasSize;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

public class AdminUserIntegrationTest extends BaseIntegrationTest {

    private static final String BASE_URL = "/admin/users";
    private static final String DEFAULT_PASSWORD = "Password123@";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private RefreshTokenRepository refreshTokenRepository;

    @Autowired
    private AdminAuditRepository adminAuditRepository;

    @Autowired
    private JwtService jwtService;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private EntityManager entityManager;

    @MockitoBean
    private EmailService emailService;

    private User adminUser;
    private String adminToken;

    private User regularUser;
    private String userToken;

    @BeforeEach
    void setUp() {
        adminUser = persistUser("admin_users_mgr", "admin_users_mgr@elingo.test", "Admin Manager",
                Role.ADMIN, true, true, null);
        adminToken = jwtService.generateAccessToken(adminUser.getId().toString(), adminUser.getRole().name());

        regularUser = persistUser("regular_target", "regular_target@elingo.test", "Regular Target",
                Role.USER, true, true, null);
        userToken = jwtService.generateAccessToken(regularUser.getId().toString(), regularUser.getRole().name());
    }

    // ─────────────────────── helpers ───────────────────────

    private User persistUser(String username, String email, String fullName,
                             Role role, boolean isVerified, boolean isActive, String banReason) {
        return userRepository.save(User.builder()
                .username(username)
                .email(email)
                .passwordHash(passwordEncoder.encode(DEFAULT_PASSWORD))
                .fullName(fullName)
                .role(role)
                .isVerified(isVerified)
                .isActive(isActive)
                .banReason(banReason)
                .build());
    }

    private RefreshToken persistActiveRefreshToken(User user) {
        return refreshTokenRepository.save(RefreshToken.builder()
                .userId(user.getId())
                .tokenId(UUID.randomUUID().toString())
                .expiresAt(LocalDateTime.now().plusDays(7))
                .revoked(false)
                .build());
    }

    private ResultActions performLockUser(Long userId, Object body, String token) throws Exception {
        return mockMvc.perform(put(BASE_URL + "/{userId}/lock", userId)
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(body)));
    }

    private ResultActions performUnlockUser(Long userId, String token) throws Exception {
        return mockMvc.perform(put(BASE_URL + "/{userId}/unlock", userId)
                .header("Authorization", "Bearer " + token));
    }

    private ResultActions performResetPassword(Long userId, Object body, String token) throws Exception {
        return mockMvc.perform(put(BASE_URL + "/{userId}/password", userId)
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(body)));
    }

    private List<AdminAuditLog> findAuditLogsForUser(Long targetUserId) {
        return adminAuditRepository.findAll().stream()
                .filter(log -> log.getTargetType() == AdminAuditTargetType.USER
                        && String.valueOf(targetUserId).equals(log.getTargetId()))
                .toList();
    }

    // ─────────────────────── searchUsers ───────────────────────

    @Nested
    @DisplayName("searchUsers")
    class SearchUsersTests {

        @Test
        @DisplayName("Search users: Success - returns paginated list with one-indexed page")
        void testSearchUsers_Success() throws Exception {
            mockMvc.perform(get(BASE_URL)
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.content", hasSize(2)))
                    .andExpect(jsonPath("$.data.page").value(1))
                    .andExpect(jsonPath("$.data.size").value(20))
                    .andExpect(jsonPath("$.data.totalElements").value(2))
                    .andExpect(jsonPath("$.data.isLast").value(true));
        }

        @Test
        @DisplayName("Search users: Success - filter by keyword matches username, email, or fullName case-insensitively")
        void testSearchUsers_Success_FilterByKeyword() throws Exception {
            persistUser("alice_wonder", "alice@elingo.test", "Alice Wonderland", Role.USER, true, true, null);
            persistUser("bob_builder", "bob_special@elingo.test", "Bob Builder", Role.USER, true, true, null);

            mockMvc.perform(get(BASE_URL)
                            .param("keyword", "WONDER")
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.content", hasSize(1)))
                    .andExpect(jsonPath("$.data.content[0].username").value("alice_wonder"));
        }

        @Test
        @DisplayName("Search users: Success - escapes LIKE wildcards in keyword")
        void testSearchUsers_Success_EscapesLikeWildcards() throws Exception {
            persistUser("user_with_literal", "literal%tag@elingo.test", "Literal User", Role.USER, true, true, null);
            persistUser("other_normal", "other@elingo.test", "Other Normal", Role.USER, true, true, null);

            mockMvc.perform(get(BASE_URL)
                            .param("keyword", "literal%tag")
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.content", hasSize(1)))
                    .andExpect(jsonPath("$.data.content[0].username").value("user_with_literal"));
        }

        @Test
        @DisplayName("Search users: Success - combined role, isVerified, isActive, and date range filters")
        void testSearchUsers_Success_CombinedFilters() throws Exception {
            User target = persistUser("locked_unverified", "locked@elingo.test", "Locked Unverified",
                    Role.USER, false, false, "Spam");
            persistUser("active_unverified", "active_unv@elingo.test", "Active Unverified",
                    Role.USER, false, true, null);

            LocalDate today = LocalDate.now();
            mockMvc.perform(get(BASE_URL)
                            .param("role", "USER")
                            .param("isVerified", "false")
                            .param("isActive", "false")
                            .param("createdFrom", today.minusDays(1).toString())
                            .param("createdTo", today.plusDays(1).toString())
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.content", hasSize(1)))
                    .andExpect(jsonPath("$.data.content[0].id").value(target.getId()));
        }

        @Test
        @DisplayName("Search users: Success - returns empty when date range has no matches")
        void testSearchUsers_Success_FutureDateRangeReturnsEmpty() throws Exception {
            LocalDate future = LocalDate.now().plusDays(10);

            mockMvc.perform(get(BASE_URL)
                            .param("createdFrom", future.toString())
                            .param("createdTo", future.plusDays(5).toString())
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.content", hasSize(0)))
                    .andExpect(jsonPath("$.data.totalElements").value(0));
        }

        @Test
        @DisplayName("Search users: Success - pagination and allowed sort field")
        void testSearchUsers_Success_PaginationAndAllowedSort() throws Exception {
            persistUser("aaa_user", "aaa@elingo.test", "AAA User", Role.USER, true, true, null);
            persistUser("zzz_user", "zzz@elingo.test", "ZZZ User", Role.USER, true, true, null);

            mockMvc.perform(get(BASE_URL)
                            .param("page", "1")
                            .param("size", "2")
                            .param("sort", "username,asc")
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.content", hasSize(2)))
                    .andExpect(jsonPath("$.data.content[0].username").value("aaa_user"))
                    .andExpect(jsonPath("$.data.page").value(1))
                    .andExpect(jsonPath("$.data.totalElements").value(4))
                    .andExpect(jsonPath("$.data.totalPages").value(2))
                    .andExpect(jsonPath("$.data.isLast").value(false));
        }

        @Test
        @DisplayName("Search users: Fail - disallowed sort property returns 400 INVALID_SORT")
        void testSearchUsers_Fail_InvalidSort() throws Exception {
            mockMvc.perform(get(BASE_URL)
                            .param("sort", "passwordHash,asc")
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("INVALID_SORT"));
        }

        @Test
        @DisplayName("Search users: Fail - createdFrom after createdTo returns 400 INVALID_DATE_RANGE")
        void testSearchUsers_Fail_InvalidDateRange() throws Exception {
            LocalDate today = LocalDate.now();
            mockMvc.perform(get(BASE_URL)
                            .param("createdFrom", today.toString())
                            .param("createdTo", today.minusDays(2).toString())
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("INVALID_DATE_RANGE"));
        }

        @Test
        @DisplayName("Search users: Fail - keyword exceeding max length returns 400 KEYWORD_INVALID")
        void testSearchUsers_Fail_KeywordTooLong() throws Exception {
            mockMvc.perform(get(BASE_URL)
                            .param("keyword", "a".repeat(101))
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("KEYWORD_INVALID"));
        }

        @Test
        @DisplayName("Search users: Fail - unauthenticated request returns 403")
        void testSearchUsers_Fail_Unauthenticated() throws Exception {
            mockMvc.perform(get(BASE_URL))
                    .andExpect(status().isForbidden());
        }

        @Test
        @DisplayName("Search users: Fail - invalid JWT token returns 401 UNAUTHENTICATED")
        void testSearchUsers_Fail_InvalidToken() throws Exception {
            mockMvc.perform(get(BASE_URL)
                            .header("Authorization", "Bearer invalid.jwt.token"))
                    .andExpect(status().isUnauthorized())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("UNAUTHENTICATED"));
        }

        @Test
        @DisplayName("Search users: Fail - regular USER role returns 403 UNAUTHORIZED")
        void testSearchUsers_Fail_ForbiddenForRegularUser() throws Exception {
            mockMvc.perform(get(BASE_URL)
                            .header("Authorization", "Bearer " + userToken))
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("UNAUTHORIZED"));
        }
    }

    // ─────────────────────── getUserById ───────────────────────

    @Nested
    @DisplayName("getUserById")
    class GetUserByIdTests {

        @Test
        @DisplayName("Get user by ID: Success - returns full admin user details")
        void testGetUserById_Success() throws Exception {
            mockMvc.perform(get(BASE_URL + "/{userId}", regularUser.getId())
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.id").value(regularUser.getId()))
                    .andExpect(jsonPath("$.data.username").value("regular_target"))
                    .andExpect(jsonPath("$.data.email").value("regular_target@elingo.test"))
                    .andExpect(jsonPath("$.data.fullName").value("Regular Target"))
                    .andExpect(jsonPath("$.data.role").value("USER"))
                    .andExpect(jsonPath("$.data.isVerified").value(true))
                    .andExpect(jsonPath("$.data.isActive").value(true))
                    .andExpect(jsonPath("$.data.hasPassword").value(true))
                    .andExpect(jsonPath("$.data.linkedGoogle").value(false));
        }

        @Test
        @DisplayName("Get user by ID: Fail - user not found returns 404 USER_NOT_FOUND")
        void testGetUserById_Fail_NotFound() throws Exception {
            mockMvc.perform(get(BASE_URL + "/{userId}", 999999L)
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("USER_NOT_FOUND"));
        }

        @Test
        @DisplayName("Get user by ID: Fail - regular USER role returns 403 UNAUTHORIZED")
        void testGetUserById_Fail_ForbiddenForRegularUser() throws Exception {
            mockMvc.perform(get(BASE_URL + "/{userId}", regularUser.getId())
                            .header("Authorization", "Bearer " + userToken))
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("UNAUTHORIZED"));
        }

        @Test
        @DisplayName("Get user by ID: Fail - unauthenticated returns 403")
        void testGetUserById_Fail_Unauthenticated() throws Exception {
            mockMvc.perform(get(BASE_URL + "/{userId}", regularUser.getId()))
                    .andExpect(status().isForbidden());
        }
    }

    // ─────────────────────── lockUser ───────────────────────

    @Nested
    @DisplayName("lockUser")
    class LockUserTests {

        @Test
        @DisplayName("Lock user: Success - deactivates user, revokes refresh tokens, and records audit log")
        void testLockUser_Success() throws Exception {
            RefreshToken activeToken = persistActiveRefreshToken(regularUser);
            String reason = "Repeated policy violation";

            performLockUser(regularUser.getId(), new LockUserRequest(reason), adminToken)
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.id").value(regularUser.getId()))
                    .andExpect(jsonPath("$.data.isActive").value(false));

            entityManager.flush();
            entityManager.clear();

            User updatedUser = userRepository.findById(regularUser.getId()).orElseThrow();
            assertThat(updatedUser.getIsActive()).isFalse();
            assertThat(updatedUser.getBanReason()).isEqualTo(reason);

            RefreshToken revokedToken = refreshTokenRepository.findById(activeToken.getId()).orElseThrow();
            assertThat(revokedToken.getRevoked()).isTrue();
            assertThat(revokedToken.getRevokedAt()).isNotNull();
            assertThat(revokedToken.getRevokedReason()).isEqualTo("ADMIN_USER_LOCKED");

            List<AdminAuditLog> auditLogs = findAuditLogsForUser(regularUser.getId());
            assertThat(auditLogs).hasSize(1);
            AdminAuditLog audit = auditLogs.getFirst();
            assertThat(audit.getAdminId()).isEqualTo(adminUser.getId());
            assertThat(audit.getAction()).isEqualTo(AdminAuditAction.USER_LOCK);
            assertThat(audit.getDetail()).isEqualTo("Reason: " + reason);
        }

        @Test
        @DisplayName("Lock user: Fail - blank reason returns 400 INVALID_REQUEST")
        void testLockUser_Fail_BlankReason() throws Exception {
            performLockUser(regularUser.getId(), new LockUserRequest("   "), adminToken)
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("INVALID_REQUEST"));
        }

        @Test
        @DisplayName("Lock user: Fail - reason exceeding 500 characters returns 400 INVALID_REQUEST")
        void testLockUser_Fail_ReasonTooLong() throws Exception {
            performLockUser(regularUser.getId(), new LockUserRequest("x".repeat(501)), adminToken)
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("INVALID_REQUEST"));
        }

        @Test
        @DisplayName("Lock user: Fail - admin cannot lock self")
        void testLockUser_Fail_CannotModifySelf() throws Exception {
            performLockUser(adminUser.getId(), new LockUserRequest("Self lock"), adminToken)
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("CANNOT_MODIFY_SELF"));

            assertThat(findAuditLogsForUser(adminUser.getId())).isEmpty();
        }

        @Test
        @DisplayName("Lock user: Fail - admin cannot lock another admin")
        void testLockUser_Fail_CannotModifyAdmin() throws Exception {
            User otherAdmin = persistUser("other_admin", "other_admin@elingo.test", "Other Admin",
                    Role.ADMIN, true, true, null);

            performLockUser(otherAdmin.getId(), new LockUserRequest("Admin conflict"), adminToken)
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("CANNOT_MODIFY_ADMIN"));

            assertThat(findAuditLogsForUser(otherAdmin.getId())).isEmpty();
        }

        @Test
        @DisplayName("Lock user: Fail - user not found returns 404 USER_NOT_FOUND")
        void testLockUser_Fail_NotFound() throws Exception {
            performLockUser(999999L, new LockUserRequest("Spam"), adminToken)
                    .andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("USER_NOT_FOUND"));
        }

        @Test
        @DisplayName("Lock user: Fail - already inactive user returns 403 USER_INACTIVE")
        void testLockUser_Fail_AlreadyInactive() throws Exception {
            User lockedUser = persistUser("already_locked", "already_locked@elingo.test", "Locked",
                    Role.USER, true, false, "Existing ban");

            performLockUser(lockedUser.getId(), new LockUserRequest("Lock again"), adminToken)
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("USER_INACTIVE"));

            assertThat(findAuditLogsForUser(lockedUser.getId())).isEmpty();
        }

        @Test
        @DisplayName("Lock user: Fail - regular USER role returns 403 UNAUTHORIZED")
        void testLockUser_Fail_ForbiddenForRegularUser() throws Exception {
            performLockUser(regularUser.getId(), new LockUserRequest("Attempt"), userToken)
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("UNAUTHORIZED"));
        }
    }

    // ─────────────────────── unlockUser ───────────────────────

    @Nested
    @DisplayName("unlockUser")
    class UnlockUserTests {

        @Test
        @DisplayName("Unlock user: Success - reactivates user, clears banReason, and records audit log")
        void testUnlockUser_Success() throws Exception {
            User lockedUser = persistUser("locked_to_unlock", "locked_unlock@elingo.test", "Locked User",
                    Role.USER, true, false, "Old ban reason");

            performUnlockUser(lockedUser.getId(), adminToken)
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.id").value(lockedUser.getId()))
                    .andExpect(jsonPath("$.data.isActive").value(true));

            entityManager.flush();
            entityManager.clear();

            User updatedUser = userRepository.findById(lockedUser.getId()).orElseThrow();
            assertThat(updatedUser.getIsActive()).isTrue();
            assertThat(updatedUser.getBanReason()).isNull();

            List<AdminAuditLog> auditLogs = findAuditLogsForUser(lockedUser.getId());
            assertThat(auditLogs).hasSize(1);
            AdminAuditLog audit = auditLogs.getFirst();
            assertThat(audit.getAdminId()).isEqualTo(adminUser.getId());
            assertThat(audit.getAction()).isEqualTo(AdminAuditAction.USER_UNLOCK);
            assertThat(audit.getDetail()).isNull();
        }

        @Test
        @DisplayName("Unlock user: Fail - admin cannot unlock self")
        void testUnlockUser_Fail_CannotModifySelf() throws Exception {
            performUnlockUser(adminUser.getId(), adminToken)
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("CANNOT_MODIFY_SELF"));
        }

        @Test
        @DisplayName("Unlock user: Fail - admin cannot unlock another admin")
        void testUnlockUser_Fail_CannotModifyAdmin() throws Exception {
            User otherAdmin = persistUser("other_admin_2", "other_admin_2@elingo.test", "Other Admin 2",
                    Role.ADMIN, true, false, "Locked");

            performUnlockUser(otherAdmin.getId(), adminToken)
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("CANNOT_MODIFY_ADMIN"));
        }

        @Test
        @DisplayName("Unlock user: Fail - user not found returns 404 USER_NOT_FOUND")
        void testUnlockUser_Fail_NotFound() throws Exception {
            performUnlockUser(999999L, adminToken)
                    .andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("USER_NOT_FOUND"));
        }

        @Test
        @DisplayName("Unlock user: Fail - already active user returns 400 USER_ALREADY_ACTIVE")
        void testUnlockUser_Fail_AlreadyActive() throws Exception {
            performUnlockUser(regularUser.getId(), adminToken)
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("USER_ALREADY_ACTIVE"));

            assertThat(findAuditLogsForUser(regularUser.getId())).isEmpty();
        }

        @Test
        @DisplayName("Unlock user: Fail - regular USER role returns 403 UNAUTHORIZED")
        void testUnlockUser_Fail_ForbiddenForRegularUser() throws Exception {
            User lockedUser = persistUser("locked_forbidden", "locked_forbidden@elingo.test", "Locked",
                    Role.USER, true, false, "Ban");

            performUnlockUser(lockedUser.getId(), userToken)
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("UNAUTHORIZED"));
        }
    }

    // ─────────────────────── resetUserPassword ───────────────────────

    @Nested
    @DisplayName("resetUserPassword")
    class ResetUserPasswordTests {

        @Test
        @DisplayName("Reset password: Success - updates password hash, revokes tokens, sends email, and records audit log")
        void testResetPassword_Success() throws Exception {
            RefreshToken activeToken = persistActiveRefreshToken(regularUser);
            String reason = "User lost access to recovery email";

            performResetPassword(regularUser.getId(), new ResetUserPasswordRequest(reason), adminToken)
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.id").value(regularUser.getId()))
                    .andExpect(jsonPath("$.data.hasPassword").value(true))
                    .andExpect(jsonPath("$.data.passwordChangedAt").isNotEmpty());

            entityManager.flush();
            entityManager.clear();

            User updatedUser = userRepository.findById(regularUser.getId()).orElseThrow();
            assertThat(passwordEncoder.matches(DEFAULT_PASSWORD, updatedUser.getPasswordHash())).isFalse();
            assertThat(updatedUser.getPasswordChangedAt()).isNotNull();

            RefreshToken revokedToken = refreshTokenRepository.findById(activeToken.getId()).orElseThrow();
            assertThat(revokedToken.getRevoked()).isTrue();
            assertThat(revokedToken.getRevokedReason()).isEqualTo("ADMIN_PASSWORD_RESET");

            verify(emailService).sendAdminResetPasswordEmail(
                    eq(regularUser.getEmail()),
                    eq(regularUser.getUsername()),
                    anyString()
            );

            List<AdminAuditLog> auditLogs = findAuditLogsForUser(regularUser.getId());
            assertThat(auditLogs).hasSize(1);
            AdminAuditLog audit = auditLogs.getFirst();
            assertThat(audit.getAdminId()).isEqualTo(adminUser.getId());
            assertThat(audit.getAction()).isEqualTo(AdminAuditAction.USER_PASSWORD_RESET);
            assertThat(audit.getDetail()).isEqualTo("Reason: " + reason);
        }

        @Test
        @DisplayName("Reset password: Fail - non-positive userId returns 400 INVALID_REQUEST")
        void testResetPassword_Fail_InvalidUserId() throws Exception {
            performResetPassword(0L, new ResetUserPasswordRequest("Valid reason"), adminToken)
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("INVALID_REQUEST"));

            verify(emailService, never()).sendAdminResetPasswordEmail(anyString(), anyString(), anyString());
        }

        @Test
        @DisplayName("Reset password: Fail - blank reason returns 400 INVALID_REQUEST")
        void testResetPassword_Fail_BlankReason() throws Exception {
            performResetPassword(regularUser.getId(), new ResetUserPasswordRequest("  "), adminToken)
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("INVALID_REQUEST"));

            verify(emailService, never()).sendAdminResetPasswordEmail(anyString(), anyString(), anyString());
        }

        @Test
        @DisplayName("Reset password: Fail - admin cannot reset own password")
        void testResetPassword_Fail_CannotModifySelf() throws Exception {
            performResetPassword(adminUser.getId(), new ResetUserPasswordRequest("Self reset"), adminToken)
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("CANNOT_MODIFY_SELF"));

            verify(emailService, never()).sendAdminResetPasswordEmail(anyString(), anyString(), anyString());
        }

        @Test
        @DisplayName("Reset password: Fail - admin cannot reset another admin password")
        void testResetPassword_Fail_CannotModifyAdmin() throws Exception {
            User otherAdmin = persistUser("other_admin_3", "other_admin_3@elingo.test", "Other Admin 3",
                    Role.ADMIN, true, true, null);

            performResetPassword(otherAdmin.getId(), new ResetUserPasswordRequest("Reset admin"), adminToken)
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("CANNOT_MODIFY_ADMIN"));

            verify(emailService, never()).sendAdminResetPasswordEmail(anyString(), anyString(), anyString());
        }

        @Test
        @DisplayName("Reset password: Fail - user not found returns 404 USER_NOT_FOUND")
        void testResetPassword_Fail_NotFound() throws Exception {
            performResetPassword(999999L, new ResetUserPasswordRequest("Not found"), adminToken)
                    .andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("USER_NOT_FOUND"));

            verify(emailService, never()).sendAdminResetPasswordEmail(anyString(), anyString(), anyString());
        }

        @Test
        @DisplayName("Reset password: Fail - inactive user returns 403 USER_INACTIVE")
        void testResetPassword_Fail_InactiveUser() throws Exception {
            User lockedUser = persistUser("locked_reset", "locked_reset@elingo.test", "Locked Reset",
                    Role.USER, true, false, "Banned");

            performResetPassword(lockedUser.getId(), new ResetUserPasswordRequest("Reset inactive"), adminToken)
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("USER_INACTIVE"));

            verify(emailService, never()).sendAdminResetPasswordEmail(anyString(), anyString(), anyString());
        }

        @Test
        @DisplayName("Reset password: Fail - regular USER role returns 403 UNAUTHORIZED")
        void testResetPassword_Fail_ForbiddenForRegularUser() throws Exception {
            performResetPassword(regularUser.getId(), new ResetUserPasswordRequest("Unauthorized"), userToken)
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("UNAUTHORIZED"));

            verify(emailService, never()).sendAdminResetPasswordEmail(anyString(), anyString(), anyString());
        }
    }
}
