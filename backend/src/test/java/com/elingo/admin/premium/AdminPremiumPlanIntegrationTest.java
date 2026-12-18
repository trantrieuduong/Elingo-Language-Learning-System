package com.elingo.admin.premium;

import com.elingo.BaseIntegrationTest;
import com.elingo.admin.audit.entity.AdminAuditAction;
import com.elingo.admin.audit.entity.AdminAuditLog;
import com.elingo.admin.audit.entity.AdminAuditTargetType;
import com.elingo.admin.audit.repository.AdminAuditRepository;
import com.elingo.auth.service.JwtService;
import com.elingo.premium.dto.request.CreatePremiumPlanRequest;
import com.elingo.premium.dto.request.UpdatePremiumPlanRequest;
import com.elingo.premium.entity.PremiumPlan;
import com.elingo.premium.repository.PremiumPlanRepository;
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
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import tools.jackson.databind.ObjectMapper;

import java.math.BigDecimal;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

public class AdminPremiumPlanIntegrationTest extends BaseIntegrationTest {

    private static final String BASE_URL = "/admin/premium/plans";
    private static final String DEFAULT_PASSWORD = "Password123@";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PremiumPlanRepository premiumPlanRepository;

    @Autowired
    private AdminAuditRepository adminAuditRepository;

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
        adminUser = persistUser("admin_plan_mgr", "admin_plan_mgr@elingo.test", Role.ADMIN);
        adminToken = jwtService.generateAccessToken(adminUser.getId().toString(), adminUser.getRole().name());

        User regularUser = persistUser("user_plan_viewer", "user_plan_viewer@elingo.test", Role.USER);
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

    private PremiumPlan persistPlan(String name, String price, int durationDays, boolean isActive) {
        return premiumPlanRepository.save(PremiumPlan.builder()
                .name(name)
                .price(new BigDecimal(price))
                .currency("VND")
                .durationDays(durationDays)
                .isActive(isActive)
                .build());
    }

    private ResultActions performCreatePlan(Object body, String token) throws Exception {
        var req = post(BASE_URL)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(body));
        if (token != null) {
            req.header("Authorization", "Bearer " + token);
        }
        return mockMvc.perform(req);
    }

    private ResultActions performUpdatePlan(Long planId, Object body, String token) throws Exception {
        var req = put(BASE_URL + "/{planId}", planId)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(body));
        if (token != null) {
            req.header("Authorization", "Bearer " + token);
        }
        return mockMvc.perform(req);
    }

    private List<AdminAuditLog> findPlanAuditLogs(Long planId) {
        return adminAuditRepository.findAll().stream()
                .filter(log -> log.getTargetType() == AdminAuditTargetType.PREMIUM_PLAN
                        && String.valueOf(planId).equals(log.getTargetId()))
                .toList();
    }

    // ─────────────────────── getAllPlans ───────────────────────

    @Nested
    @DisplayName("getAllPlans")
    class GetAllPlansTests {

        @Test
        @DisplayName("Get all plans: Success - returns both active and inactive plans sorted by price ascending")
        void testGetAllPlans_Success() throws Exception {
            PremiumPlan expensiveActive = persistPlan("Pro Yearly", "899000.00", 365, true);
            PremiumPlan cheapInactive = persistPlan("Starter Weekly", "29000.00", 7, false);

            mockMvc.perform(get(BASE_URL)
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data", hasSize(2)))
                    .andExpect(jsonPath("$.data[0].id").value(cheapInactive.getId()))
                    .andExpect(jsonPath("$.data[0].isActive").value(false))
                    .andExpect(jsonPath("$.data[1].id").value(expensiveActive.getId()))
                    .andExpect(jsonPath("$.data[1].isActive").value(true));
        }

        @Test
        @DisplayName("Get all plans: Fail - unauthenticated request returns 403")
        void testGetAllPlans_Fail_Unauthenticated() throws Exception {
            mockMvc.perform(get(BASE_URL))
                    .andExpect(status().isForbidden());
        }

        @Test
        @DisplayName("Get all plans: Fail - invalid JWT token returns 401 UNAUTHENTICATED")
        void testGetAllPlans_Fail_InvalidToken() throws Exception {
            mockMvc.perform(get(BASE_URL)
                            .header("Authorization", "Bearer invalid.jwt.token"))
                    .andExpect(status().isUnauthorized())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("UNAUTHENTICATED"));
        }

        @Test
        @DisplayName("Get all plans: Fail - regular USER role returns 403 UNAUTHORIZED")
        void testGetAllPlans_Fail_ForbiddenForRegularUser() throws Exception {
            mockMvc.perform(get(BASE_URL)
                            .header("Authorization", "Bearer " + userToken))
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("UNAUTHORIZED"));
        }
    }

    // ─────────────────────── getPlanById ───────────────────────

    @Nested
    @DisplayName("getPlanById")
    class GetPlanByIdTests {

        @Test
        @DisplayName("Get plan by ID: Success - returns plan details even when inactive")
        void testGetPlanById_Success() throws Exception {
            PremiumPlan plan = persistPlan("Pro Monthly", "99000.00", 30, false);

            mockMvc.perform(get(BASE_URL + "/{planId}", plan.getId())
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.id").value(plan.getId()))
                    .andExpect(jsonPath("$.data.name").value("Pro Monthly"))
                    .andExpect(jsonPath("$.data.price").value(99000.00))
                    .andExpect(jsonPath("$.data.currency").value("VND"))
                    .andExpect(jsonPath("$.data.durationDays").value(30))
                    .andExpect(jsonPath("$.data.isActive").value(false));
        }

        @Test
        @DisplayName("Get plan by ID: Fail - non-positive planId returns 400 INVALID_REQUEST")
        void testGetPlanById_Fail_InvalidId() throws Exception {
            mockMvc.perform(get(BASE_URL + "/{planId}", 0L)
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("INVALID_REQUEST"));
        }

        @Test
        @DisplayName("Get plan by ID: Fail - not found returns 404 PREMIUM_PLAN_NOT_FOUND")
        void testGetPlanById_Fail_NotFound() throws Exception {
            mockMvc.perform(get(BASE_URL + "/{planId}", 999999L)
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("PREMIUM_PLAN_NOT_FOUND"));
        }

        @Test
        @DisplayName("Get plan by ID: Fail - regular USER role returns 403 UNAUTHORIZED")
        void testGetPlanById_Fail_ForbiddenForRegularUser() throws Exception {
            PremiumPlan plan = persistPlan("Pro Monthly", "99000.00", 30, true);

            mockMvc.perform(get(BASE_URL + "/{planId}", plan.getId())
                            .header("Authorization", "Bearer " + userToken))
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("UNAUTHORIZED"));
        }
    }

    // ─────────────────────── createPlan ───────────────────────

    @Nested
    @DisplayName("createPlan")
    class CreatePlanTests {

        @Test
        @DisplayName("Create plan: Success - persists inactive plan with normalized currency and records audit log")
        void testCreatePlan_Success() throws Exception {
            CreatePremiumPlanRequest request = new CreatePremiumPlanRequest(
                    "Pro Quarterly",
                    new BigDecimal("249000.00"),
                    " vnd ",
                    90
            );

            String responseJson = performCreatePlan(request, adminToken)
                    .andExpect(status().isCreated())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.id").isNumber())
                    .andExpect(jsonPath("$.data.name").value("Pro Quarterly"))
                    .andExpect(jsonPath("$.data.price").value(249000.00))
                    .andExpect(jsonPath("$.data.currency").value("VND"))
                    .andExpect(jsonPath("$.data.durationDays").value(90))
                    .andExpect(jsonPath("$.data.isActive").value(false))
                    .andReturn()
                    .getResponse()
                    .getContentAsString();

            Long createdId = objectMapper.readTree(responseJson).path("data").path("id").asLong();

            entityManager.flush();
            entityManager.clear();

            PremiumPlan saved = premiumPlanRepository.findById(createdId).orElseThrow();
            assertThat(saved.getName()).isEqualTo("Pro Quarterly");
            assertThat(saved.getPrice()).isEqualByComparingTo("249000.00");
            assertThat(saved.getCurrency()).isEqualTo("VND");
            assertThat(saved.getDurationDays()).isEqualTo(90);
            assertThat(saved.getIsActive()).isFalse();

            List<AdminAuditLog> audits = findPlanAuditLogs(createdId);
            assertThat(audits).hasSize(1);
            assertThat(audits.getFirst().getAdminId()).isEqualTo(adminUser.getId());
            assertThat(audits.getFirst().getAction()).isEqualTo(AdminAuditAction.PLAN_CREATE);
            assertThat(audits.getFirst().getDetail()).contains("Pro Quarterly");
        }

        @Test
        @DisplayName("Create plan: Fail - invalid payload returns 400 INVALID_REQUEST without persisting")
        void testCreatePlan_Fail_ValidationError() throws Exception {
            CreatePremiumPlanRequest request = new CreatePremiumPlanRequest(
                    "   ",
                    new BigDecimal("-10.00"),
                    "VND",
                    0
            );

            performCreatePlan(request, adminToken)
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("INVALID_REQUEST"));

            assertThat(premiumPlanRepository.count()).isZero();
            assertThat(adminAuditRepository.findAll()).isEmpty();
        }

        @Test
        @DisplayName("Create plan: Fail - regular USER role returns 403 UNAUTHORIZED")
        void testCreatePlan_Fail_ForbiddenForRegularUser() throws Exception {
            CreatePremiumPlanRequest request = new CreatePremiumPlanRequest(
                    "Unauthorized Plan",
                    new BigDecimal("99000.00"),
                    "VND",
                    30
            );

            performCreatePlan(request, userToken)
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("UNAUTHORIZED"));

            assertThat(premiumPlanRepository.count()).isZero();
        }
    }

    // ─────────────────────── updatePlan ───────────────────────

    @Nested
    @DisplayName("updatePlan")
    class UpdatePlanTests {

        @Test
        @DisplayName("Update plan: Success - updates name and price and records audit log")
        void testUpdatePlan_Success() throws Exception {
            PremiumPlan plan = persistPlan("Pro Monthly", "99000.00", 30, true);
            UpdatePremiumPlanRequest request = new UpdatePremiumPlanRequest(
                    "Pro Monthly (Promo)",
                    new BigDecimal("79000.00")
            );

            performUpdatePlan(plan.getId(), request, adminToken)
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.id").value(plan.getId()))
                    .andExpect(jsonPath("$.data.name").value("Pro Monthly (Promo)"))
                    .andExpect(jsonPath("$.data.price").value(79000.00))
                    .andExpect(jsonPath("$.data.durationDays").value(30))
                    .andExpect(jsonPath("$.data.isActive").value(true));

            entityManager.flush();
            entityManager.clear();

            PremiumPlan updated = premiumPlanRepository.findById(plan.getId()).orElseThrow();
            assertThat(updated.getName()).isEqualTo("Pro Monthly (Promo)");
            assertThat(updated.getPrice()).isEqualByComparingTo("79000.00");

            List<AdminAuditLog> audits = findPlanAuditLogs(plan.getId());
            assertThat(audits).hasSize(1);
            assertThat(audits.getFirst().getAction()).isEqualTo(AdminAuditAction.PLAN_UPDATE);
            assertThat(audits.getFirst().getAdminId()).isEqualTo(adminUser.getId());
        }

        @Test
        @DisplayName("Update plan: Fail - plan not found returns 404 PREMIUM_PLAN_NOT_FOUND")
        void testUpdatePlan_Fail_NotFound() throws Exception {
            UpdatePremiumPlanRequest request = new UpdatePremiumPlanRequest("Missing", new BigDecimal("50000.00"));

            performUpdatePlan(999999L, request, adminToken)
                    .andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("PREMIUM_PLAN_NOT_FOUND"));
        }

        @Test
        @DisplayName("Update plan: Fail - validation error returns 400 INVALID_REQUEST without audit log")
        void testUpdatePlan_Fail_ValidationError() throws Exception {
            PremiumPlan plan = persistPlan("Pro Monthly", "99000.00", 30, true);
            UpdatePremiumPlanRequest request = new UpdatePremiumPlanRequest("", new BigDecimal("-1.00"));

            performUpdatePlan(plan.getId(), request, adminToken)
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("INVALID_REQUEST"));

            assertThat(findPlanAuditLogs(plan.getId())).isEmpty();
        }
    }

    // ─────────────────────── disablePlan & enablePlan ───────────────────────

    @Nested
    @DisplayName("disableAndEnablePlan")
    class DisableAndEnablePlanTests {

        @Test
        @DisplayName("Disable plan: Success - sets isActive=false and records PLAN_DISABLE audit")
        void testDisablePlan_Success() throws Exception {
            PremiumPlan plan = persistPlan("Active Plan", "99000.00", 30, true);

            mockMvc.perform(put(BASE_URL + "/{planId}/disable", plan.getId())
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.id").value(plan.getId()))
                    .andExpect(jsonPath("$.data.isActive").value(false));

            entityManager.flush();
            entityManager.clear();

            assertThat(premiumPlanRepository.findById(plan.getId()).orElseThrow().getIsActive()).isFalse();
            List<AdminAuditLog> audits = findPlanAuditLogs(plan.getId());
            assertThat(audits).hasSize(1);
            assertThat(audits.getFirst().getAction()).isEqualTo(AdminAuditAction.PLAN_DISABLE);
        }

        @Test
        @DisplayName("Disable plan: Fail - already inactive returns 400 PREMIUM_PLAN_ALREADY_INACTIVE")
        void testDisablePlan_Fail_AlreadyInactive() throws Exception {
            PremiumPlan plan = persistPlan("Inactive Plan", "99000.00", 30, false);

            mockMvc.perform(put(BASE_URL + "/{planId}/disable", plan.getId())
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("PREMIUM_PLAN_ALREADY_INACTIVE"));

            assertThat(findPlanAuditLogs(plan.getId())).isEmpty();
        }

        @Test
        @DisplayName("Enable plan: Success - sets isActive=true and records PLAN_ENABLE audit")
        void testEnablePlan_Success() throws Exception {
            PremiumPlan plan = persistPlan("Inactive Plan", "99000.00", 30, false);

            mockMvc.perform(put(BASE_URL + "/{planId}/enable", plan.getId())
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.id").value(plan.getId()))
                    .andExpect(jsonPath("$.data.isActive").value(true));

            entityManager.flush();
            entityManager.clear();

            assertThat(premiumPlanRepository.findById(plan.getId()).orElseThrow().getIsActive()).isTrue();
            List<AdminAuditLog> audits = findPlanAuditLogs(plan.getId());
            assertThat(audits).hasSize(1);
            assertThat(audits.getFirst().getAction()).isEqualTo(AdminAuditAction.PLAN_ENABLE);
        }

        @Test
        @DisplayName("Enable plan: Fail - already active returns 400 PREMIUM_PLAN_ALREADY_ACTIVE")
        void testEnablePlan_Fail_AlreadyActive() throws Exception {
            PremiumPlan plan = persistPlan("Active Plan", "99000.00", 30, true);

            mockMvc.perform(put(BASE_URL + "/{planId}/enable", plan.getId())
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("PREMIUM_PLAN_ALREADY_ACTIVE"));

            assertThat(findPlanAuditLogs(plan.getId())).isEmpty();
        }

        @Test
        @DisplayName("Enable/Disable plan: Fail - regular USER role returns 403 UNAUTHORIZED")
        void testTogglePlan_Fail_ForbiddenForRegularUser() throws Exception {
            PremiumPlan plan = persistPlan("Plan", "99000.00", 30, true);

            mockMvc.perform(put(BASE_URL + "/{planId}/disable", plan.getId())
                            .header("Authorization", "Bearer " + userToken))
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("UNAUTHORIZED"));

            assertThat(premiumPlanRepository.findById(plan.getId()).orElseThrow().getIsActive()).isTrue();
        }
    }
}
