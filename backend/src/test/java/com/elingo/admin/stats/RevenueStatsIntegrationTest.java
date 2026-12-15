package com.elingo.admin.stats;

import com.elingo.BaseIntegrationTest;
import com.elingo.admin.stats.dto.response.RevenueStatsResponses;
import com.elingo.auth.service.JwtService;
import com.elingo.common.service.RedisService;
import com.elingo.premium.entity.PaymentTransaction;
import com.elingo.premium.entity.PaymentTransactionStatus;
import com.elingo.premium.entity.PremiumPlan;
import com.elingo.premium.entity.SubscriptionStatus;
import com.elingo.premium.entity.UserSubscription;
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
import org.mockito.Mockito;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import tools.jackson.databind.ObjectMapper;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import static org.hamcrest.Matchers.hasSize;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

public class RevenueStatsIntegrationTest extends BaseIntegrationTest {

    private static final String BASE_URL = "/admin/stats/revenue";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private RedisService redisService;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PremiumPlanRepository premiumPlanRepository;

    @Autowired
    private PaymentTransactionRepository paymentTransactionRepository;

    @Autowired
    private UserSubscriptionRepository userSubscriptionRepository;

    @Autowired
    private JwtService jwtService;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private EntityManager entityManager;

    private User adminUser;
    private String adminToken;

    private User regularUser;
    private String userToken;

    @BeforeEach
    void setUp() {
        Mockito.reset(redisService);

        adminUser = persistUser("admin_rev_stats", "admin_rev_stats@elingo.test", Role.ADMIN);
        adminToken = jwtService.generateAccessToken(adminUser.getId().toString(), adminUser.getRole().name());

        regularUser = persistUser("user_rev_stats", "user_rev_stats@elingo.test", Role.USER);
        userToken = jwtService.generateAccessToken(regularUser.getId().toString(), regularUser.getRole().name());
    }

    private User persistUser(String username, String email, Role role) {
        return userRepository.save(User.builder()
                .username(username)
                .email(email)
                .passwordHash(passwordEncoder.encode("Password123@"))
                .fullName(username)
                .role(role)
                .isVerified(true)
                .isActive(true)
                .build());
    }

    private PremiumPlan persistPlan(String name, String price, int days) {
        return premiumPlanRepository.save(PremiumPlan.builder()
                .name(name)
                .price(new BigDecimal(price))
                .currency("VND")
                .durationDays(days)
                .isActive(true)
                .build());
    }

    private PaymentTransaction persistTx(User user, PremiumPlan plan, BigDecimal amount,
                                         PaymentTransactionStatus status, LocalDateTime paidAt) {
        return paymentTransactionRepository.save(PaymentTransaction.builder()
                .user(user)
                .plan(plan)
                .amount(amount)
                .currency("VND")
                .providerRefCode("ELGO-" + UUID.randomUUID())
                .status(status)
                .paidAt(paidAt)
                .build());
    }

    /**
     * Luồng query DB thật của /timeseries dùng native SQL DATE_FORMAT/DATE_SUB (MySQL),
     * nên trên H2 chỉ kiểm chứng tầng Security, Validation và Redis cache hit.
     */
    @Nested
    @DisplayName("getRevenueTimeSeries")
    class GetRevenueTimeSeriesTests {

        @Test
        @DisplayName("Get revenue timeseries: Success - returns cached payload on Redis hit")
        void testGetRevenueTimeSeries_Success_RedisCacheHit() throws Exception {
            LocalDate today = LocalDate.now();
            String cacheKey = String.format("admin:stats:revenue:timeseries:from=%s&to=%s&granularity=DAY", today, today);
            RevenueStatsResponses.RevenueTimeSeriesResponse cached = new RevenueStatsResponses.RevenueTimeSeriesResponse(
                    new BigDecimal("199000.00"),
                    2L,
                    "VND",
                    List.of(new RevenueStatsResponses.RevenuePoint(today,
                            new BigDecimal("199000.00"), 2L, new BigDecimal("199000.00"))),
                    LocalDateTime.now()
            );
            when(redisService.get(cacheKey)).thenReturn(objectMapper.writeValueAsString(cached));

            mockMvc.perform(get(BASE_URL + "/timeseries")
                            .param("from", today.toString())
                            .param("to", today.toString())
                            .param("granularity", "DAY")
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.totalSuccessTransactions").value(2))
                    .andExpect(jsonPath("$.data.currency").value("VND"));
        }

        @Test
        @DisplayName("Get revenue timeseries: Fail - invalid date range returns 400 INVALID_DATE_RANGE")
        void testGetRevenueTimeSeries_Fail_InvalidDateRange() throws Exception {
            LocalDate today = LocalDate.now();
            mockMvc.perform(get(BASE_URL + "/timeseries")
                            .param("from", today.toString())
                            .param("to", today.minusDays(3).toString())
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors[0].code").value("INVALID_DATE_RANGE"));
        }

        @Test
        @DisplayName("Get revenue timeseries: Fail - regular USER returns 403 UNAUTHORIZED")
        void testGetRevenueTimeSeries_Fail_ForbiddenForRegularUser() throws Exception {
            mockMvc.perform(get(BASE_URL + "/timeseries")
                            .header("Authorization", "Bearer " + userToken))
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.errors[0].code").value("UNAUTHORIZED"));
        }
    }

    @Nested
    @DisplayName("getRevenueBreakdown")
    class GetRevenueBreakdownTests {

        @Test
        @DisplayName("Get revenue breakdown: Success - computes revenue by plan and transaction status breakdown")
        void testGetRevenueBreakdown_Success() throws Exception {
            PremiumPlan monthly = persistPlan("Pro Monthly", "100000.00", 30);
            PremiumPlan yearly = persistPlan("Pro Yearly", "300000.00", 365);

            LocalDateTime now = LocalDateTime.now();
            persistTx(regularUser, monthly, new BigDecimal("100000.00"), PaymentTransactionStatus.SUCCESS, now);
            persistTx(regularUser, yearly, new BigDecimal("300000.00"), PaymentTransactionStatus.SUCCESS, now);
            persistTx(regularUser, monthly, new BigDecimal("100000.00"), PaymentTransactionStatus.PENDING, null);
            persistTx(regularUser, monthly, new BigDecimal("100000.00"), PaymentTransactionStatus.FAILED, null);
            persistTx(regularUser, monthly, new BigDecimal("100000.00"), PaymentTransactionStatus.REFUNDED, now);

            entityManager.flush();
            entityManager.clear();

            LocalDate today = LocalDate.now();
            mockMvc.perform(get(BASE_URL + "/breakdown")
                            .param("from", today.minusDays(1).toString())
                            .param("to", today.plusDays(1).toString())
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.byPlan", hasSize(2)))
                    .andExpect(jsonPath("$.data.byPlan[0].planName").value("Pro Yearly"))
                    .andExpect(jsonPath("$.data.byPlan[0].percentage").value(75.0))
                    .andExpect(jsonPath("$.data.byPlan[1].planName").value("Pro Monthly"))
                    .andExpect(jsonPath("$.data.byPlan[1].percentage").value(25.0))
                    .andExpect(jsonPath("$.data.statusBreakdown.totalTransactions").value(5))
                    .andExpect(jsonPath("$.data.statusBreakdown.successCount").value(2))
                    .andExpect(jsonPath("$.data.statusBreakdown.pendingCount").value(1))
                    .andExpect(jsonPath("$.data.statusBreakdown.failedCount").value(1))
                    .andExpect(jsonPath("$.data.statusBreakdown.refundedCount").value(1))
                    .andExpect(jsonPath("$.data.statusBreakdown.successRate").value(40.0));

            verify(redisService).save(contains("admin:stats:revenue:breakdown:"), anyString(), anyLong());
        }

        @Test
        @DisplayName("Get revenue breakdown: Success - returns empty breakdown when no transactions in range")
        void testGetRevenueBreakdown_Success_EmptyRange() throws Exception {
            LocalDate past = LocalDate.now().minusDays(20);
            mockMvc.perform(get(BASE_URL + "/breakdown")
                            .param("from", past.toString())
                            .param("to", past.plusDays(2).toString())
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.byPlan", hasSize(0)))
                    .andExpect(jsonPath("$.data.statusBreakdown.totalTransactions").value(0))
                    .andExpect(jsonPath("$.data.statusBreakdown.successRate").value(0.0));
        }

        @Test
        @DisplayName("Get revenue breakdown: Fail - invalid date range returns 400 INVALID_DATE_RANGE")
        void testGetRevenueBreakdown_Fail_InvalidDateRange() throws Exception {
            LocalDate today = LocalDate.now();
            mockMvc.perform(get(BASE_URL + "/breakdown")
                            .param("from", today.toString())
                            .param("to", today.minusDays(1).toString())
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors[0].code").value("INVALID_DATE_RANGE"));
        }

        @Test
        @DisplayName("Get revenue breakdown: Fail - regular USER returns 403 UNAUTHORIZED")
        void testGetRevenueBreakdown_Fail_ForbiddenForRegularUser() throws Exception {
            mockMvc.perform(get(BASE_URL + "/breakdown")
                            .header("Authorization", "Bearer " + userToken))
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.errors[0].code").value("UNAUTHORIZED"));
        }
    }

    @Nested
    @DisplayName("getSubscriptionStats")
    class GetSubscriptionStatsTests {

        @Test
        @DisplayName("Get subscription stats: Success - counts only currently active subscriptions and computes premium rate")
        void testGetSubscriptionStats_Success() throws Exception {
            User secondUser = persistUser("sub_user_2", "sub_user_2@elingo.test", Role.USER);
            PremiumPlan monthly = persistPlan("Pro Monthly", "99000.00", 30);
            PremiumPlan yearly = persistPlan("Pro Yearly", "990000.00", 365);

            // Active subscriptions for 2 distinct users (total users = 3)
            userSubscriptionRepository.save(UserSubscription.builder()
                    .user(regularUser)
                    .plan(monthly)
                    .status(SubscriptionStatus.ACTIVE)
                    .startAt(LocalDateTime.now().minusDays(2))
                    .endAt(LocalDateTime.now().plusDays(28))
                    .build());
            userSubscriptionRepository.save(UserSubscription.builder()
                    .user(secondUser)
                    .plan(yearly)
                    .status(SubscriptionStatus.ACTIVE)
                    .startAt(LocalDateTime.now().minusDays(5))
                    .endAt(LocalDateTime.now().plusDays(360))
                    .build());
            // Expired subscription must be excluded
            userSubscriptionRepository.save(UserSubscription.builder()
                    .user(adminUser)
                    .plan(monthly)
                    .status(SubscriptionStatus.ACTIVE)
                    .startAt(LocalDateTime.now().minusDays(40))
                    .endAt(LocalDateTime.now().minusDays(1))
                    .build());

            entityManager.flush();
            entityManager.clear();

            mockMvc.perform(get(BASE_URL + "/subscriptions")
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.totalActiveSubscriptions").value(2))
                    .andExpect(jsonPath("$.data.totalPremiumUsers").value(2))
                    .andExpect(jsonPath("$.data.totalSystemUsers").value(3))
                    .andExpect(jsonPath("$.data.premiumRate").value(66.67))
                    .andExpect(jsonPath("$.data.activeByPlan", hasSize(2)));

            verify(redisService).save(eq("admin:stats:subscriptions:latest"), anyString(), anyLong());
        }

        @Test
        @DisplayName("Get subscription stats: Success - returns cached payload on Redis hit")
        void testGetSubscriptionStats_Success_RedisCacheHit() throws Exception {
            RevenueStatsResponses.SubscriptionStatsResponse cached = new RevenueStatsResponses.SubscriptionStatsResponse(
                    120L, 110L, 1000L, 11.0, List.of(), LocalDateTime.now()
            );
            when(redisService.get("admin:stats:subscriptions:latest"))
                    .thenReturn(objectMapper.writeValueAsString(cached));

            mockMvc.perform(get(BASE_URL + "/subscriptions")
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.totalActiveSubscriptions").value(120))
                    .andExpect(jsonPath("$.data.premiumRate").value(11.0));
        }

        @Test
        @DisplayName("Get subscription stats: Fail - unauthenticated returns 403")
        void testGetSubscriptionStats_Fail_Unauthenticated() throws Exception {
            mockMvc.perform(get(BASE_URL + "/subscriptions"))
                    .andExpect(status().isForbidden());
        }

        @Test
        @DisplayName("Get subscription stats: Fail - regular USER returns 403 UNAUTHORIZED")
        void testGetSubscriptionStats_Fail_ForbiddenForRegularUser() throws Exception {
            mockMvc.perform(get(BASE_URL + "/subscriptions")
                            .header("Authorization", "Bearer " + userToken))
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.errors[0].code").value("UNAUTHORIZED"));
        }
    }
}
