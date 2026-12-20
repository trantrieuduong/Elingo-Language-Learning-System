package com.elingo.admin.audit;

import com.elingo.BaseIntegrationTest;
import com.elingo.admin.audit.entity.AdminAuditAction;
import com.elingo.admin.audit.entity.AdminAuditLog;
import com.elingo.admin.audit.entity.AdminAuditTargetType;
import com.elingo.admin.audit.repository.AdminAuditRepository;
import com.elingo.admin.audit.service.AdminAuditService;
import com.elingo.auth.service.JwtService;
import com.elingo.user.entity.Role;
import com.elingo.user.entity.User;
import com.elingo.user.repository.UserRepository;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDateTime;

import static org.hamcrest.Matchers.hasItems;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

public class AdminAuditIntegrationTest extends BaseIntegrationTest {

    private static final String BASE_URL = "/admin/audit-logs";
    private static final String ACTIONS_URL = BASE_URL + "/actions";
    private static final String TARGET_TYPES_URL = BASE_URL + "/target-types";
    private static final String DEFAULT_PASSWORD = "Password123@";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private AdminAuditRepository adminAuditRepository;

    @Autowired
    private AdminAuditService adminAuditService;

    @Autowired
    private JwtService jwtService;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private EntityManager entityManager;

    private User adminUser;
    private String adminToken;
    private String userToken;

    @BeforeEach
    void setUp() {
        adminUser = persistUser("admin_audit_mgr", "admin_audit_mgr@elingo.test", Role.ADMIN);
        adminToken = jwtService.generateAccessToken(adminUser.getId().toString(), adminUser.getRole().name());

        User regularUser = persistUser("user_audit_viewer", "user_audit_viewer@elingo.test", Role.USER);
        userToken = jwtService.generateAccessToken(regularUser.getId().toString(), regularUser.getRole().name());
    }

    // ─────────────────────── helpers ───────────────────────

    private User persistUser(String username, String email, Role role) {
        return userRepository.save(User.builder()
                .username(username)
                .email(email)
                .passwordHash(passwordEncoder.encode(DEFAULT_PASSWORD))
                .fullName(username)
                .role(role)
                .isVerified(true)
                .isActive(true)
                .build());
    }

    private AdminAuditLog persistLog(Long adminId,
                                     AdminAuditAction action,
                                     AdminAuditTargetType targetType,
                                     String targetId,
                                     String detail,
                                     String ipAddress) {
        return adminAuditRepository.save(AdminAuditLog.builder()
                .adminId(adminId)
                .action(action)
                .targetType(targetType)
                .targetId(targetId)
                .detail(detail)
                .ipAddress(ipAddress)
                .build());
    }

    // ─────────────────────── search ───────────────────────

    @Nested
    @DisplayName("search")
    class SearchAuditLogsTests {

        @Test
        @DisplayName("Search audit logs: Success - returns paginated logs with one-indexed page")
        void testSearch_Success_Pagination() throws Exception {
            AdminAuditLog first = persistLog(adminUser.getId(), AdminAuditAction.USER_LOCK,
                    AdminAuditTargetType.USER, "101", "Spam behavior", "127.0.0.1");
            AdminAuditLog second = persistLog(adminUser.getId(), AdminAuditAction.PLAN_CREATE,
                    AdminAuditTargetType.PREMIUM_PLAN, "202", "Created Pro Monthly", "10.0.0.1");
            persistLog(adminUser.getId() + 1, AdminAuditAction.BADGE_DELETE,
                    AdminAuditTargetType.BADGE, "303", null, "192.168.1.1");

            entityManager.flush();
            entityManager.clear();

            mockMvc.perform(get(BASE_URL)
                            .param("page", "1")
                            .param("size", "2")
                            .param("sort", "id,asc")
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.page").value(1))
                    .andExpect(jsonPath("$.data.size").value(2))
                    .andExpect(jsonPath("$.data.totalElements").value(3))
                    .andExpect(jsonPath("$.data.totalPages").value(2))
                    .andExpect(jsonPath("$.data.isLast").value(false))
                    .andExpect(jsonPath("$.data.content", hasSize(2)))
                    .andExpect(jsonPath("$.data.content[0].id").value(first.getId()))
                    .andExpect(jsonPath("$.data.content[0].action").value("USER_LOCK"))
                    .andExpect(jsonPath("$.data.content[0].targetType").value("USER"))
                    .andExpect(jsonPath("$.data.content[0].targetId").value("101"))
                    .andExpect(jsonPath("$.data.content[0].detail").value("Spam behavior"))
                    .andExpect(jsonPath("$.data.content[0].ipAddress").value("127.0.0.1"))
                    .andExpect(jsonPath("$.data.content[1].id").value(second.getId()));
        }

        @Test
        @DisplayName("Search audit logs: Success - combined filters match exact target and trim targetId")
        void testSearch_Success_CombinedFilters() throws Exception {
            AdminAuditLog target = persistLog(adminUser.getId(), AdminAuditAction.SYSTEM_CONFIG_UPDATE,
                    AdminAuditTargetType.SYSTEM_CONFIG, "cfg-42", "Updated config", "127.0.0.1");
            persistLog(adminUser.getId(), AdminAuditAction.SYSTEM_CONFIG_UPDATE,
                    AdminAuditTargetType.SYSTEM_CONFIG, "cfg-99", "Other config", "127.0.0.1");
            persistLog(adminUser.getId() + 5, AdminAuditAction.USER_UNLOCK,
                    AdminAuditTargetType.USER, "cfg-42", "Different admin and type", "127.0.0.1");

            LocalDateTime from = LocalDateTime.now().minusDays(1);
            LocalDateTime to = LocalDateTime.now().plusDays(1);

            mockMvc.perform(get(BASE_URL)
                            .param("adminId", adminUser.getId().toString())
                            .param("action", "SYSTEM_CONFIG_UPDATE")
                            .param("targetType", "SYSTEM_CONFIG")
                            .param("targetId", "  cfg-42  ")
                            .param("from", from.toString())
                            .param("to", to.toString())
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.content", hasSize(1)))
                    .andExpect(jsonPath("$.data.content[0].id").value(target.getId()))
                    .andExpect(jsonPath("$.data.content[0].detail").value("Updated config"));
        }

        @Test
        @DisplayName("Search audit logs: Success - records and truncates long fields via AdminAuditService")
        void testSearch_Success_ServiceRecordTruncation() throws Exception {
            String longTargetId = "T".repeat(80);
            String longDetail = "D".repeat(1200);
            String longIp = "1".repeat(60);

            adminAuditService.record(
                    adminUser.getId(),
                    AdminAuditAction.ORPHANED_CARDS_CLEANUP,
                    AdminAuditTargetType.CARD,
                    longTargetId,
                    longDetail,
                    longIp
            );

            entityManager.flush();
            entityManager.clear();

            mockMvc.perform(get(BASE_URL)
                            .param("action", "ORPHANED_CARDS_CLEANUP")
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.content", hasSize(1)))
                    .andExpect(jsonPath("$.data.content[0].targetId").value("T".repeat(AdminAuditLog.TARGET_ID_MAX)))
                    .andExpect(jsonPath("$.data.content[0].detail").value("D".repeat(AdminAuditLog.DETAIL_MAX)))
                    .andExpect(jsonPath("$.data.content[0].ipAddress").value("1".repeat(AdminAuditLog.IP_MAX)));
        }

        @Test
        @DisplayName("Search audit logs: Success - returns empty page when no logs match")
        void testSearch_Success_EmptyResult() throws Exception {
            persistLog(adminUser.getId(), AdminAuditAction.USER_LOCK,
                    AdminAuditTargetType.USER, "1", "Locked", "127.0.0.1");

            mockMvc.perform(get(BASE_URL)
                            .param("action", "TRANSACTION_REFUND")
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.content", hasSize(0)))
                    .andExpect(jsonPath("$.data.totalElements").value(0));
        }

        @Test
        @DisplayName("Search audit logs: Fail - invalid adminId returns 400 INVALID_REQUEST")
        void testSearch_Fail_NonPositiveAdminId() throws Exception {
            mockMvc.perform(get(BASE_URL)
                            .param("adminId", "0")
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].field").value("adminId"))
                    .andExpect(jsonPath("$.errors[0].code").value("INVALID_REQUEST"));
        }

        @Test
        @DisplayName("Search audit logs: Fail - targetId exceeding max length returns 400 INVALID_REQUEST")
        void testSearch_Fail_TargetIdTooLong() throws Exception {
            mockMvc.perform(get(BASE_URL)
                            .param("targetId", "x".repeat(65))
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].field").value("targetId"))
                    .andExpect(jsonPath("$.errors[0].code").value("INVALID_REQUEST"));
        }

        @Test
        @DisplayName("Search audit logs: Fail - from after to returns 400 INVALID_REQUEST")
        void testSearch_Fail_InvalidDateRange() throws Exception {
            LocalDateTime now = LocalDateTime.now();

            mockMvc.perform(get(BASE_URL)
                            .param("from", now.toString())
                            .param("to", now.minusHours(2).toString())
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("INVALID_REQUEST"));
        }

        @Test
        @DisplayName("Search audit logs: Fail - invalid action enum returns 400 PARAM_TYPE_MISMATCH")
        void testSearch_Fail_InvalidEnumParam() throws Exception {
            mockMvc.perform(get(BASE_URL)
                            .param("action", "UNKNOWN_ACTION")
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].field").value("action"))
                    .andExpect(jsonPath("$.errors[0].code").value("PARAM_TYPE_MISMATCH"));
        }

        @Test
        @DisplayName("Search audit logs: Fail - disallowed sort field returns 400 INVALID_SORT")
        void testSearch_Fail_InvalidSort() throws Exception {
            mockMvc.perform(get(BASE_URL)
                            .param("sort", "detail,asc")
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("INVALID_SORT"));
        }

        @Test
        @DisplayName("Search audit logs: Fail - security checks return 403/401")
        void testSearch_Fail_Security() throws Exception {
            mockMvc.perform(get(BASE_URL))
                    .andExpect(status().isForbidden());

            mockMvc.perform(get(BASE_URL)
                            .header("Authorization", "Bearer invalid.jwt.token"))
                    .andExpect(status().isUnauthorized())
                    .andExpect(jsonPath("$.errors[0].code").value("UNAUTHENTICATED"));

            mockMvc.perform(get(BASE_URL)
                            .header("Authorization", "Bearer " + userToken))
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.errors[0].code").value("UNAUTHORIZED"));
        }
    }

    // ─────────────────────── getActions ───────────────────────

    @Nested
    @DisplayName("getActions")
    class GetActionsTests {

        @Test
        @DisplayName("Get audit actions: Success - returns all AdminAuditAction enum names")
        void testGetActions_Success() throws Exception {
            mockMvc.perform(get(ACTIONS_URL)
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data", hasSize(AdminAuditAction.values().length)))
                    .andExpect(jsonPath("$.data", hasItems(
                            "USER_LOCK", "SYSTEM_CONFIG_UPDATE", "PLAN_CREATE", "USER_XP_ADJUST"
                    )));
        }

        @Test
        @DisplayName("Get audit actions: Fail - security checks return 403/401")
        void testGetActions_Fail_Security() throws Exception {
            mockMvc.perform(get(ACTIONS_URL))
                    .andExpect(status().isForbidden());

            mockMvc.perform(get(ACTIONS_URL)
                            .header("Authorization", "Bearer invalid.jwt.token"))
                    .andExpect(status().isUnauthorized())
                    .andExpect(jsonPath("$.errors[0].code").value("UNAUTHENTICATED"));

            mockMvc.perform(get(ACTIONS_URL)
                            .header("Authorization", "Bearer " + userToken))
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.errors[0].code").value("UNAUTHORIZED"));
        }
    }

    // ─────────────────────── getTargetTypes ───────────────────────

    @Nested
    @DisplayName("getTargetTypes")
    class GetTargetTypesTests {

        @Test
        @DisplayName("Get audit target types: Success - returns all AdminAuditTargetType enum names")
        void testGetTargetTypes_Success() throws Exception {
            mockMvc.perform(get(TARGET_TYPES_URL)
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data", hasSize(AdminAuditTargetType.values().length)))
                    .andExpect(jsonPath("$.data", hasItems(
                            "USER", "SYSTEM_CONFIG", "PREMIUM_PLAN", "BADGE"
                    )));
        }

        @Test
        @DisplayName("Get audit target types: Fail - security checks return 403/401")
        void testGetTargetTypes_Fail_Security() throws Exception {
            mockMvc.perform(get(TARGET_TYPES_URL))
                    .andExpect(status().isForbidden());

            mockMvc.perform(get(TARGET_TYPES_URL)
                            .header("Authorization", "Bearer invalid.jwt.token"))
                    .andExpect(status().isUnauthorized())
                    .andExpect(jsonPath("$.errors[0].code").value("UNAUTHENTICATED"));

            mockMvc.perform(get(TARGET_TYPES_URL)
                            .header("Authorization", "Bearer " + userToken))
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.errors[0].code").value("UNAUTHORIZED"));
        }
    }
}
