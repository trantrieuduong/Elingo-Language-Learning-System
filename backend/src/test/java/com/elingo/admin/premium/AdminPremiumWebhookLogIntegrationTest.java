package com.elingo.admin.premium;

import com.elingo.BaseIntegrationTest;
import com.elingo.auth.service.JwtService;
import com.elingo.premium.entity.PaymentProvider;
import com.elingo.premium.entity.PaymentTransaction;
import com.elingo.premium.entity.PaymentTransactionStatus;
import com.elingo.premium.entity.PaymentWebhookLog;
import com.elingo.premium.entity.PremiumPlan;
import com.elingo.premium.entity.WebhookLogStatus;
import com.elingo.premium.repository.PaymentProviderRepository;
import com.elingo.premium.repository.PaymentTransactionRepository;
import com.elingo.premium.repository.PaymentWebhookLogRepository;
import com.elingo.premium.repository.PremiumPlanRepository;
import com.elingo.user.entity.Role;
import com.elingo.user.entity.User;
import com.elingo.user.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

public class AdminPremiumWebhookLogIntegrationTest extends BaseIntegrationTest {

    private static final String BASE_URL = "/admin/premium/webhook-logs";
    private static final String DEFAULT_PASSWORD = "Password123@";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PremiumPlanRepository premiumPlanRepository;

    @Autowired
    private PaymentProviderRepository paymentProviderRepository;

    @Autowired
    private PaymentTransactionRepository paymentTransactionRepository;

    @Autowired
    private PaymentWebhookLogRepository paymentWebhookLogRepository;

    @Autowired
    private JwtService jwtService;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private String adminToken;
    private String userToken;
    private PaymentProvider sepayProvider;
    private PaymentTransaction sampleTx;

    @BeforeEach
    void setUp() {
        User adminUser = persistUser("admin_wh_mgr", "admin_wh_mgr@elingo.test", Role.ADMIN);
        adminToken = jwtService.generateAccessToken(adminUser.getId().toString(), adminUser.getRole().name());

        User regularUser = persistUser("user_wh_viewer", "user_wh_viewer@elingo.test", Role.USER);
        userToken = jwtService.generateAccessToken(regularUser.getId().toString(), regularUser.getRole().name());

        sepayProvider = paymentProviderRepository.save(PaymentProvider.builder()
                .code("SEPAY_WH_" + UUID.randomUUID().toString().substring(0, 6))
                .name("SePay Webhook")
                .isActive(true)
                .build());

        PremiumPlan plan = premiumPlanRepository.save(PremiumPlan.builder()
                .name("Pro Monthly")
                .price(new BigDecimal("99000.00"))
                .currency("VND")
                .durationDays(30)
                .isActive(true)
                .build());

        sampleTx = paymentTransactionRepository.save(PaymentTransaction.builder()
                .user(regularUser)
                .plan(plan)
                .provider(sepayProvider)
                .amount(plan.getPrice())
                .currency("VND")
                .providerRefCode("ELGO_WH_" + UUID.randomUUID().toString().substring(0, 6))
                .status(PaymentTransactionStatus.SUCCESS)
                .paidAt(LocalDateTime.now())
                .build());
    }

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

    private PaymentWebhookLog persistLog(PaymentProvider provider, PaymentTransaction tx, String eventId,
                                       boolean signatureValid, WebhookLogStatus status, String payload) {
        return paymentWebhookLogRepository.save(PaymentWebhookLog.builder()
                .provider(provider)
                .transaction(tx)
                .eventId(eventId)
                .signatureValid(signatureValid)
                .status(status)
                .payload(payload)
                .processedAt(status == WebhookLogStatus.PROCESSED ? LocalDateTime.now() : null)
                .build());
    }

    // ─────────────────────── searchWebhookLogs ───────────────────────

    @Nested
    @DisplayName("searchWebhookLogs")
    class SearchWebhookLogsTests {

        @Test
        @DisplayName("Search webhook logs: Success - filters by providerId, transactionId, status, signatureValid, and date range")
        void testSearchWebhookLogs_Success_CombinedFilters() throws Exception {
            PaymentWebhookLog matched = persistLog(
                    sepayProvider, sampleTx, "evt_matched_1",
                    true, WebhookLogStatus.PROCESSED, "{\"id\":1}"
            );
            persistLog(
                    sepayProvider, null, "evt_ignored_2",
                    false, WebhookLogStatus.IGNORED, "{\"id\":2}"
            );

            LocalDate today = LocalDate.now();
            mockMvc.perform(get(BASE_URL)
                            .param("providerId", sepayProvider.getId().toString())
                            .param("transactionId", sampleTx.getId().toString())
                            .param("status", "PROCESSED")
                            .param("signatureValid", "true")
                            .param("receivedFrom", today.minusDays(1).toString())
                            .param("receivedTo", today.plusDays(1).toString())
                            .param("sort", "id,asc")
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.content", hasSize(1)))
                    .andExpect(jsonPath("$.data.page").value(1))
                    .andExpect(jsonPath("$.data.content[0].id").value(matched.getId()))
                    .andExpect(jsonPath("$.data.content[0].eventId").value("evt_matched_1"))
                    .andExpect(jsonPath("$.data.content[0].providerCode").value(sepayProvider.getCode()));
        }

        @Test
        @DisplayName("Search webhook logs: Fail - disallowed sort field returns 400 INVALID_SORT")
        void testSearchWebhookLogs_Fail_InvalidSort() throws Exception {
            mockMvc.perform(get(BASE_URL)
                            .param("sort", "payload,asc")
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("INVALID_SORT"));
        }

        @Test
        @DisplayName("Search webhook logs: Fail - invalid date range returns 400 INVALID_DATE_RANGE")
        void testSearchWebhookLogs_Fail_InvalidDateRange() throws Exception {
            LocalDate today = LocalDate.now();
            mockMvc.perform(get(BASE_URL)
                            .param("receivedFrom", today.toString())
                            .param("receivedTo", today.minusDays(2).toString())
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("INVALID_DATE_RANGE"));
        }

        @Test
        @DisplayName("Search webhook logs: Fail - security checks return 403/401")
        void testSearchWebhookLogs_Fail_Security() throws Exception {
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

    // ─────────────────────── getWebhookLogById ───────────────────────

    @Nested
    @DisplayName("getWebhookLogById")
    class GetWebhookLogByIdTests {

        @Test
        @DisplayName("Get webhook log by ID: Success - returns full details including raw payload")
        void testGetWebhookLogById_Success() throws Exception {
            String rawPayload = "{\"id\":12345,\"transferAmount\":99000}";
            PaymentWebhookLog log = persistLog(
                    sepayProvider, sampleTx, "evt_detail_1",
                    true, WebhookLogStatus.PROCESSED, rawPayload
            );

            mockMvc.perform(get(BASE_URL + "/{logId}", log.getId())
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.id").value(log.getId()))
                    .andExpect(jsonPath("$.data.providerId").value(sepayProvider.getId()))
                    .andExpect(jsonPath("$.data.providerCode").value(sepayProvider.getCode()))
                    .andExpect(jsonPath("$.data.transactionId").value(sampleTx.getId()))
                    .andExpect(jsonPath("$.data.eventId").value("evt_detail_1"))
                    .andExpect(jsonPath("$.data.signatureValid").value(true))
                    .andExpect(jsonPath("$.data.status").value("PROCESSED"))
                    .andExpect(jsonPath("$.data.payload").value(rawPayload));
        }

        @Test
        @DisplayName("Get webhook log by ID: Fail - non-positive ID returns 400 INVALID_REQUEST")
        void testGetWebhookLogById_Fail_InvalidId() throws Exception {
            mockMvc.perform(get(BASE_URL + "/{logId}", 0L)
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors[0].code").value("INVALID_REQUEST"));
        }

        @Test
        @DisplayName("Get webhook log by ID: Fail - not found returns 404 PAYMENT_WEBHOOK_LOG_NOT_FOUND")
        void testGetWebhookLogById_Fail_NotFound() throws Exception {
            mockMvc.perform(get(BASE_URL + "/{logId}", 999999L)
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.errors[0].code").value("PAYMENT_WEBHOOK_LOG_NOT_FOUND"));
        }

        @Test
        @DisplayName("Get webhook log by ID: Fail - regular USER role returns 403 UNAUTHORIZED")
        void testGetWebhookLogById_Fail_ForbiddenForRegularUser() throws Exception {
            PaymentWebhookLog log = persistLog(
                    sepayProvider, sampleTx, "evt_forbidden_1",
                    true, WebhookLogStatus.PROCESSED, "{}"
            );

            mockMvc.perform(get(BASE_URL + "/{logId}", log.getId())
                            .header("Authorization", "Bearer " + userToken))
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.errors[0].code").value("UNAUTHORIZED"));
        }
    }
}
