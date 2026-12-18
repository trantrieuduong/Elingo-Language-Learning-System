package com.elingo.admin.premium;

import com.elingo.BaseIntegrationTest;
import com.elingo.admin.audit.entity.AdminAuditAction;
import com.elingo.admin.audit.entity.AdminAuditLog;
import com.elingo.admin.audit.entity.AdminAuditTargetType;
import com.elingo.admin.audit.repository.AdminAuditRepository;
import com.elingo.auth.service.JwtService;
import com.elingo.common.event.NotificationEvent;
import com.elingo.common.event.PaymentSucceededEvent;
import com.elingo.common.service.SystemConfigService;
import com.elingo.premium.dto.request.TransactionReasonRequest;
import com.elingo.premium.entity.PaymentProvider;
import com.elingo.premium.entity.PaymentTransaction;
import com.elingo.premium.entity.PaymentTransactionStatus;
import com.elingo.premium.entity.PremiumPlan;
import com.elingo.premium.entity.SubscriptionStatus;
import com.elingo.premium.entity.UserSubscription;
import com.elingo.premium.repository.PaymentProviderRepository;
import com.elingo.premium.repository.PaymentTransactionRepository;
import com.elingo.premium.repository.PremiumPlanRepository;
import com.elingo.premium.repository.UserSubscriptionRepository;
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
import org.springframework.test.context.event.ApplicationEvents;
import org.springframework.test.context.event.RecordApplicationEvents;
import org.springframework.test.context.transaction.AfterTransaction;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import tools.jackson.databind.ObjectMapper;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@RecordApplicationEvents
public class AdminPremiumTransactionIntegrationTest extends BaseIntegrationTest {

    private static final String BASE_URL = "/admin/premium/transactions";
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
    private PaymentProviderRepository paymentProviderRepository;

    @Autowired
    private PaymentTransactionRepository paymentTransactionRepository;

    @Autowired
    private UserSubscriptionRepository userSubscriptionRepository;

    @Autowired
    private AdminAuditRepository adminAuditRepository;

    @Autowired
    private SystemConfigService systemConfigService;

    @Autowired
    private JwtService jwtService;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private EntityManager entityManager;

    @Autowired
    private ApplicationEvents applicationEvents;

    private User adminUser;
    private String adminToken;
    private User buyerUser;
    private String userToken;
    private PremiumPlan monthlyPlan;
    private PaymentProvider sepayProvider;

    @BeforeEach
    void setUp() {
        systemConfigService.reload();

        adminUser = persistUser("admin_tx_mgr", "admin_tx_mgr@elingo.test", "Admin Tx", Role.ADMIN);
        adminToken = jwtService.generateAccessToken(adminUser.getId().toString(), adminUser.getRole().name());

        buyerUser = persistUser("buyer_tx_user", "buyer_tx@elingo.test", "Buyer User", Role.USER);
        userToken = jwtService.generateAccessToken(buyerUser.getId().toString(), buyerUser.getRole().name());

        monthlyPlan = premiumPlanRepository.save(PremiumPlan.builder()
                .name("Pro Monthly")
                .price(new BigDecimal("99000.00"))
                .currency("VND")
                .durationDays(30)
                .isActive(true)
                .build());

        sepayProvider = paymentProviderRepository.save(PaymentProvider.builder()
                .code("SEPAY_TEST_" + UUID.randomUUID().toString().substring(0, 6))
                .name("SePay Test")
                .isActive(true)
                .build());
    }

    @AfterTransaction
    void reloadConfigCache() {
        systemConfigService.reload();
    }

    // ─────────────────────── helpers ───────────────────────

    private User persistUser(String username, String email, String fullName, Role role) {
        return userRepository.save(User.builder()
                .username(username)
                .email(email)
                .passwordHash(passwordEncoder.encode(DEFAULT_PASSWORD))
                .fullName(fullName)
                .role(role)
                .isVerified(true)
                .isActive(true)
                .build());
    }

    private PaymentTransaction persistTransaction(User user, PremiumPlan plan, PaymentProvider provider,
                                                  UserSubscription subscription, String refCode,
                                                  PaymentTransactionStatus status, LocalDateTime paidAt) {
        return paymentTransactionRepository.save(PaymentTransaction.builder()
                .user(user)
                .plan(plan)
                .provider(provider)
                .subscription(subscription)
                .amount(plan.getPrice())
                .currency(plan.getCurrency())
                .providerRefCode(refCode)
                .status(status)
                .paidAt(paidAt)
                .build());
    }

    private ResultActions performConfirm(Long txId, Object body, String token) throws Exception {
        var req = put(BASE_URL + "/{transactionId}/confirm", txId)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(body));
        if (token != null) {
            req.header("Authorization", "Bearer " + token);
        }
        return mockMvc.perform(req);
    }

    private ResultActions performRefund(Long txId, Object body, String token) throws Exception {
        var req = put(BASE_URL + "/{transactionId}/refund", txId)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(body));
        if (token != null) {
            req.header("Authorization", "Bearer " + token);
        }
        return mockMvc.perform(req);
    }

    private List<AdminAuditLog> findTransactionAudits(Long txId) {
        return adminAuditRepository.findAll().stream()
                .filter(log -> log.getTargetType() == AdminAuditTargetType.TRANSACTION
                        && String.valueOf(txId).equals(log.getTargetId()))
                .toList();
    }

    // ─────────────────────── searchTransactions ───────────────────────

    @Nested
    @DisplayName("searchTransactions")
    class SearchTransactionsTests {

        @Test
        @DisplayName("Search transactions: Success - returns paginated results with one-indexed page")
        void testSearchTransactions_Success() throws Exception {
            persistTransaction(buyerUser, monthlyPlan, sepayProvider, null,
                    "ELGO111111", PaymentTransactionStatus.PENDING, null);
            persistTransaction(buyerUser, monthlyPlan, sepayProvider, null,
                    "ELGO222222", PaymentTransactionStatus.SUCCESS, LocalDateTime.now());

            mockMvc.perform(get(BASE_URL)
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.content", hasSize(2)))
                    .andExpect(jsonPath("$.data.page").value(1))
                    .andExpect(jsonPath("$.data.totalElements").value(2));
        }

        @Test
        @DisplayName("Search transactions: Success - combined keyword, status, planId, userId, and date range filters")
        void testSearchTransactions_Success_CombinedFilters() throws Exception {
            User otherUser = persistUser("other_buyer", "other_buyer@elingo.test", "Other Buyer", Role.USER);
            PaymentTransaction target = persistTransaction(buyerUser, monthlyPlan, sepayProvider, null,
                    "ELGO_MATCH_99", PaymentTransactionStatus.PENDING, null);
            persistTransaction(otherUser, monthlyPlan, sepayProvider, null,
                    "ELGO_OTHER_88", PaymentTransactionStatus.SUCCESS, LocalDateTime.now());

            LocalDate today = LocalDate.now();
            mockMvc.perform(get(BASE_URL)
                            .param("keyword", "match_99")
                            .param("status", "PENDING")
                            .param("planId", monthlyPlan.getId().toString())
                            .param("userId", buyerUser.getId().toString())
                            .param("createdFrom", today.minusDays(1).toString())
                            .param("createdTo", today.plusDays(1).toString())
                            .param("sort", "amount,asc")
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.content", hasSize(1)))
                    .andExpect(jsonPath("$.data.content[0].id").value(target.getId()))
                    .andExpect(jsonPath("$.data.content[0].providerRefCode").value("ELGO_MATCH_99"));
        }

        @Test
        @DisplayName("Search transactions: Fail - disallowed sort property returns 400 INVALID_SORT")
        void testSearchTransactions_Fail_InvalidSort() throws Exception {
            mockMvc.perform(get(BASE_URL)
                            .param("sort", "metadata,asc")
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("INVALID_SORT"));
        }

        @Test
        @DisplayName("Search transactions: Fail - createdFrom after createdTo returns 400 INVALID_DATE_RANGE")
        void testSearchTransactions_Fail_InvalidDateRange() throws Exception {
            LocalDate today = LocalDate.now();
            mockMvc.perform(get(BASE_URL)
                            .param("createdFrom", today.toString())
                            .param("createdTo", today.minusDays(1).toString())
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("INVALID_DATE_RANGE"));
        }

        @Test
        @DisplayName("Search transactions: Fail - unauthenticated returns 403, invalid JWT returns 401, USER returns 403")
        void testSearchTransactions_Fail_Security() throws Exception {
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

    // ─────────────────────── getTransactionById ───────────────────────

    @Nested
    @DisplayName("getTransactionById")
    class GetTransactionByIdTests {

        @Test
        @DisplayName("Get transaction by ID: Success - returns full transaction details")
        void testGetTransactionById_Success() throws Exception {
            PaymentTransaction tx = persistTransaction(buyerUser, monthlyPlan, sepayProvider, null,
                    "ELGO_DETAIL_1", PaymentTransactionStatus.PENDING, null);

            mockMvc.perform(get(BASE_URL + "/{transactionId}", tx.getId())
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.id").value(tx.getId()))
                    .andExpect(jsonPath("$.data.providerRefCode").value("ELGO_DETAIL_1"))
                    .andExpect(jsonPath("$.data.userId").value(buyerUser.getId()))
                    .andExpect(jsonPath("$.data.planId").value(monthlyPlan.getId()))
                    .andExpect(jsonPath("$.data.providerCode").value(sepayProvider.getCode()))
                    .andExpect(jsonPath("$.data.status").value("PENDING"));
        }

        @Test
        @DisplayName("Get transaction by ID: Fail - non-positive ID returns 400 INVALID_REQUEST")
        void testGetTransactionById_Fail_InvalidId() throws Exception {
            mockMvc.perform(get(BASE_URL + "/{transactionId}", 0L)
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors[0].code").value("INVALID_REQUEST"));
        }

        @Test
        @DisplayName("Get transaction by ID: Fail - not found returns 404 PAYMENT_TRANSACTION_NOT_FOUND")
        void testGetTransactionById_Fail_NotFound() throws Exception {
            mockMvc.perform(get(BASE_URL + "/{transactionId}", 999999L)
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.errors[0].code").value("PAYMENT_TRANSACTION_NOT_FOUND"));
        }
    }

    // ─────────────────────── confirmManually ───────────────────────

    @Nested
    @DisplayName("confirmManually")
    class ConfirmManuallyTests {

        @Test
        @DisplayName("Confirm manually: Success - marks PENDING as SUCCESS, activates subscription, publishes events, records audit")
        void testConfirmManually_Success_ActivatesNewSubscription() throws Exception {
            PaymentTransaction tx = persistTransaction(buyerUser, monthlyPlan, sepayProvider, null,
                    "ELGO_CONFIRM_1", PaymentTransactionStatus.PENDING, null);
            String reason = "Verified bank transfer #FT001";

            performConfirm(tx.getId(), new TransactionReasonRequest(reason), adminToken)
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.id").value(tx.getId()))
                    .andExpect(jsonPath("$.data.status").value("SUCCESS"))
                    .andExpect(jsonPath("$.data.subscriptionStatus").value("ACTIVE"))
                    .andExpect(jsonPath("$.data.subscriptionId").isNumber())
                    .andExpect(jsonPath("$.data.paidAt").isNotEmpty());

            entityManager.flush();
            entityManager.clear();

            PaymentTransaction updatedTx = paymentTransactionRepository.findById(tx.getId()).orElseThrow();
            assertThat(updatedTx.getStatus()).isEqualTo(PaymentTransactionStatus.SUCCESS);
            assertThat(updatedTx.getPaidAt()).isNotNull();
            assertThat(updatedTx.getMetadata()).contains("manualConfirmed", reason);
            assertThat(updatedTx.getSubscription()).isNotNull();

            UserSubscription sub = userSubscriptionRepository.findById(updatedTx.getSubscription().getId()).orElseThrow();
            assertThat(sub.getStatus()).isEqualTo(SubscriptionStatus.ACTIVE);
            assertThat(sub.getUser().getId()).isEqualTo(buyerUser.getId());
            assertThat(sub.getEndAt()).isAfter(sub.getStartAt().plusDays(29));

            assertThat(applicationEvents.stream(PaymentSucceededEvent.class).count()).isEqualTo(1);
            assertThat(applicationEvents.stream(NotificationEvent.class).count()).isEqualTo(1);

            List<AdminAuditLog> audits = findTransactionAudits(tx.getId());
            assertThat(audits).hasSize(1);
            assertThat(audits.getFirst().getAction()).isEqualTo(AdminAuditAction.TRANSACTION_MANUAL_CONFIRM);
            assertThat(audits.getFirst().getAdminId()).isEqualTo(adminUser.getId());
            assertThat(audits.getFirst().getDetail()).isEqualTo(reason);
        }

        @Test
        @DisplayName("Confirm manually: Success - extends existing ACTIVE subscription duration")
        void testConfirmManually_Success_ExtendsExistingActiveSubscription() throws Exception {
            LocalDateTime existingEnd = LocalDateTime.now().plusDays(10).truncatedTo(ChronoUnit.SECONDS);
            UserSubscription activeSub = userSubscriptionRepository.save(UserSubscription.builder()
                    .user(buyerUser)
                    .plan(monthlyPlan)
                    .status(SubscriptionStatus.ACTIVE)
                    .startAt(LocalDateTime.now().minusDays(20))
                    .endAt(existingEnd)
                    .build());

            PaymentTransaction tx = persistTransaction(buyerUser, monthlyPlan, sepayProvider, null,
                    "ELGO_EXTEND_1", PaymentTransactionStatus.PENDING, null);

            performConfirm(tx.getId(), new TransactionReasonRequest("Manual extend"), adminToken)
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.subscriptionId").value(activeSub.getId()));

            entityManager.flush();
            entityManager.clear();

            UserSubscription extended = userSubscriptionRepository.findById(activeSub.getId()).orElseThrow();
            assertThat(extended.getEndAt()).isEqualTo(existingEnd.plusDays(monthlyPlan.getDurationDays()));
        }

        @Test
        @DisplayName("Confirm manually: Fail - non-PENDING transaction returns 400 PAYMENT_TRANSACTION_ALREADY_PROCESSED")
        void testConfirmManually_Fail_AlreadyProcessed() throws Exception {
            PaymentTransaction tx = persistTransaction(buyerUser, monthlyPlan, sepayProvider, null,
                    "ELGO_DONE_1", PaymentTransactionStatus.SUCCESS, LocalDateTime.now());

            performConfirm(tx.getId(), new TransactionReasonRequest("Duplicate confirm"), adminToken)
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors[0].code").value("PAYMENT_TRANSACTION_ALREADY_PROCESSED"));

            assertThat(findTransactionAudits(tx.getId())).isEmpty();
        }

        @Test
        @DisplayName("Confirm manually: Fail - blank reason returns 400 INVALID_REQUEST")
        void testConfirmManually_Fail_BlankReason() throws Exception {
            PaymentTransaction tx = persistTransaction(buyerUser, monthlyPlan, sepayProvider, null,
                    "ELGO_BLANK_1", PaymentTransactionStatus.PENDING, null);

            performConfirm(tx.getId(), new TransactionReasonRequest("  "), adminToken)
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors[0].code").value("INVALID_REQUEST"));

            assertThat(findTransactionAudits(tx.getId())).isEmpty();
        }

        @Test
        @DisplayName("Confirm manually: Fail - regular USER role returns 403 UNAUTHORIZED")
        void testConfirmManually_Fail_ForbiddenForRegularUser() throws Exception {
            PaymentTransaction tx = persistTransaction(buyerUser, monthlyPlan, sepayProvider, null,
                    "ELGO_FORBIDDEN_1", PaymentTransactionStatus.PENDING, null);

            performConfirm(tx.getId(), new TransactionReasonRequest("Hack"), userToken)
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.errors[0].code").value("UNAUTHORIZED"));

            assertThat(paymentTransactionRepository.findById(tx.getId()).orElseThrow().getStatus())
                    .isEqualTo(PaymentTransactionStatus.PENDING);
        }
    }

    // ─────────────────────── refundTransaction ───────────────────────

    @Nested
    @DisplayName("refundTransaction")
    class RefundTransactionTests {

        @Test
        @DisplayName("Refund transaction: Success - marks SUCCESS as REFUNDED, cancels subscription, and records audit log")
        void testRefundTransaction_Success() throws Exception {
            LocalDateTime paidAt = LocalDateTime.now().minusHours(2);
            UserSubscription activeSub = userSubscriptionRepository.save(UserSubscription.builder()
                    .user(buyerUser)
                    .plan(monthlyPlan)
                    .status(SubscriptionStatus.ACTIVE)
                    .startAt(paidAt)
                    .endAt(paidAt.plusDays(monthlyPlan.getDurationDays()))
                    .build());

            PaymentTransaction tx = persistTransaction(buyerUser, monthlyPlan, sepayProvider, activeSub,
                    "ELGO_REFUND_1", PaymentTransactionStatus.SUCCESS, paidAt);
            String reason = "Customer requested refund via ticket #101";

            performRefund(tx.getId(), new TransactionReasonRequest(reason), adminToken)
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.id").value(tx.getId()))
                    .andExpect(jsonPath("$.data.status").value("REFUNDED"))
                    .andExpect(jsonPath("$.data.subscriptionStatus").value("CANCELLED"));

            entityManager.flush();
            entityManager.clear();

            PaymentTransaction refundedTx = paymentTransactionRepository.findById(tx.getId()).orElseThrow();
            assertThat(refundedTx.getStatus()).isEqualTo(PaymentTransactionStatus.REFUNDED);
            assertThat(refundedTx.getMetadata()).contains("refunded", reason);

            UserSubscription cancelledSub = userSubscriptionRepository.findById(activeSub.getId()).orElseThrow();
            assertThat(cancelledSub.getStatus()).isEqualTo(SubscriptionStatus.CANCELLED);

            List<AdminAuditLog> audits = findTransactionAudits(tx.getId());
            assertThat(audits).hasSize(1);
            assertThat(audits.getFirst().getAction()).isEqualTo(AdminAuditAction.TRANSACTION_REFUND);
            assertThat(audits.getFirst().getDetail()).isEqualTo(reason);
        }

        @Test
        @DisplayName("Refund transaction: Fail - PENDING transaction returns 400 PAYMENT_TRANSACTION_NOT_REFUNDABLE")
        void testRefundTransaction_Fail_NotRefundable() throws Exception {
            PaymentTransaction tx = persistTransaction(buyerUser, monthlyPlan, sepayProvider, null,
                    "ELGO_REFUND_PENDING", PaymentTransactionStatus.PENDING, null);

            performRefund(tx.getId(), new TransactionReasonRequest("Cannot refund pending"), adminToken)
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors[0].code").value("PAYMENT_TRANSACTION_NOT_REFUNDABLE"));

            assertThat(findTransactionAudits(tx.getId())).isEmpty();
        }

        @Test
        @DisplayName("Refund transaction: Fail - past refund window returns 400 PAYMENT_TRANSACTION_REFUND_EXPIRED")
        void testRefundTransaction_Fail_RefundExpired() throws Exception {
            LocalDateTime oldPaidAt = LocalDateTime.now().minusDays(5);
            PaymentTransaction tx = persistTransaction(buyerUser, monthlyPlan, sepayProvider, null,
                    "ELGO_REFUND_OLD", PaymentTransactionStatus.SUCCESS, oldPaidAt);

            performRefund(tx.getId(), new TransactionReasonRequest("Too late"), adminToken)
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors[0].code").value("PAYMENT_TRANSACTION_REFUND_EXPIRED"));

            assertThat(findTransactionAudits(tx.getId())).isEmpty();
        }

        @Test
        @DisplayName("Refund transaction: Fail - not found returns 404 PAYMENT_TRANSACTION_NOT_FOUND")
        void testRefundTransaction_Fail_NotFound() throws Exception {
            performRefund(999999L, new TransactionReasonRequest("Missing"), adminToken)
                    .andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.errors[0].code").value("PAYMENT_TRANSACTION_NOT_FOUND"));
        }

        @Test
        @DisplayName("Refund transaction: Fail - regular USER role returns 403 UNAUTHORIZED")
        void testRefundTransaction_Fail_ForbiddenForRegularUser() throws Exception {
            PaymentTransaction tx = persistTransaction(buyerUser, monthlyPlan, sepayProvider, null,
                    "ELGO_REFUND_FORBIDDEN", PaymentTransactionStatus.SUCCESS, LocalDateTime.now());

            performRefund(tx.getId(), new TransactionReasonRequest("Unauthorized refund"), userToken)
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.errors[0].code").value("UNAUTHORIZED"));
        }
    }
}
