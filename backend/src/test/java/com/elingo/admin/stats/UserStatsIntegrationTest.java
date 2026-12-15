package com.elingo.admin.stats;

import com.elingo.BaseIntegrationTest;
import com.elingo.admin.stats.dto.response.UserStatsResponses;
import com.elingo.auth.service.JwtService;
import com.elingo.common.service.RedisService;
import com.elingo.gamification.entity.Level;
import com.elingo.gamification.entity.UserXp;
import com.elingo.gamification.repository.LevelRepository;
import com.elingo.gamification.repository.UserXpRepository;
import com.elingo.premium.entity.PremiumPlan;
import com.elingo.premium.entity.SubscriptionStatus;
import com.elingo.premium.entity.UserSubscription;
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

import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

public class UserStatsIntegrationTest extends BaseIntegrationTest {

    private static final String BASE_URL = "/admin/stats/users";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private RedisService redisService;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private UserXpRepository userXpRepository;

    @Autowired
    private LevelRepository levelRepository;

    @Autowired
    private PremiumPlanRepository premiumPlanRepository;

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

        adminUser = persistUser("admin_stats_user", "admin_stats@elingo.test", Role.ADMIN, true, true);
        adminToken = jwtService.generateAccessToken(adminUser.getId().toString(), adminUser.getRole().name());

        regularUser = persistUser("learner_stats_user", "learner_stats@elingo.test", Role.USER, true, true);
        userToken = jwtService.generateAccessToken(regularUser.getId().toString(), regularUser.getRole().name());
    }

    private User persistUser(String username, String email, Role role, boolean isVerified, boolean isActive) {
        return userRepository.save(User.builder()
                .username(username)
                .email(email)
                .passwordHash(passwordEncoder.encode("Password123@"))
                .fullName(username)
                .role(role)
                .isVerified(isVerified)
                .isActive(isActive)
                .build());
    }

    /**
     * Luồng query DB thật của /growth dùng native SQL DATE_FORMAT/DATE_SUB (MySQL),
     * nên trên H2 chỉ kiểm chứng tầng Security, Validation và Redis cache hit.
     */
    @Nested
    @DisplayName("getUserGrowth")
    class GetUserGrowthTests {

        @Test
        @DisplayName("Get user growth: Success - returns cached payload on Redis hit")
        void testGetUserGrowth_Success_RedisCacheHit() throws Exception {
            LocalDate today = LocalDate.now();
            String cacheKey = String.format("admin:stats:users:growth:from=%s&to=%s&granularity=DAY", today, today);
            UserStatsResponses.UserGrowthResponse cached = new UserStatsResponses.UserGrowthResponse(
                    99L,
                    List.of(new UserStatsResponses.StatPoint<>(today.toString(), 5L)),
                    List.of(new UserStatsResponses.StatPoint<>(today.toString(), 104L)),
                    LocalDateTime.now()
            );
            when(redisService.get(cacheKey)).thenReturn(objectMapper.writeValueAsString(cached));

            mockMvc.perform(get(BASE_URL + "/growth")
                            .param("from", today.toString())
                            .param("to", today.toString())
                            .param("granularity", "DAY")
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.totalBeforeRange").value(99))
                    .andExpect(jsonPath("$.data.newUsers[0].value").value(5));
        }

        @Test
        @DisplayName("Get user growth: Fail - from after to returns 400 INVALID_DATE_RANGE")
        void testGetUserGrowth_Fail_FromAfterTo() throws Exception {
            LocalDate today = LocalDate.now();
            mockMvc.perform(get(BASE_URL + "/growth")
                            .param("from", today.toString())
                            .param("to", today.minusDays(1).toString())
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("INVALID_DATE_RANGE"));
        }

        @Test
        @DisplayName("Get user growth: Fail - DAY range exceeding 90 days returns 400 INVALID_DATE_RANGE")
        void testGetUserGrowth_Fail_ExceedMaxDays() throws Exception {
            LocalDate today = LocalDate.now();
            mockMvc.perform(get(BASE_URL + "/growth")
                            .param("from", today.minusDays(90).toString())
                            .param("to", today.toString())
                            .param("granularity", "DAY")
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("INVALID_DATE_RANGE"));
        }

        @Test
        @DisplayName("Get user growth: Fail - regular USER returns 403 UNAUTHORIZED")
        void testGetUserGrowth_Fail_ForbiddenForRegularUser() throws Exception {
            mockMvc.perform(get(BASE_URL + "/growth")
                            .header("Authorization", "Bearer " + userToken))
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.errors[0].code").value("UNAUTHORIZED"));
        }
    }

    /**
     * Luồng query DB thật của /activity dùng native SQL DATE_FORMAT (MySQL),
     * nên trên H2 chỉ kiểm chứng tầng Security, Validation và Redis cache hit.
     */
    @Nested
    @DisplayName("getUserActivity")
    class GetUserActivityTests {

        @Test
        @DisplayName("Get user activity: Success - returns cached payload on Redis hit")
        void testGetUserActivity_Success_RedisCacheHit() throws Exception {
            LocalDate today = LocalDate.now();
            String cacheKey = String.format("admin:stats:users:activity:from=%s&to=%s&granularity=DAY", today, today);
            UserStatsResponses.UserActivityResponse cached = new UserStatsResponses.UserActivityResponse(
                    15L, 45L, 120L, 12.5,
                    List.of(new UserStatsResponses.StatPoint<>(today.toString(), 15L)),
                    LocalDateTime.now()
            );
            when(redisService.get(cacheKey)).thenReturn(objectMapper.writeValueAsString(cached));

            mockMvc.perform(get(BASE_URL + "/activity")
                            .param("from", today.toString())
                            .param("to", today.toString())
                            .param("granularity", "DAY")
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.currentDau").value(15))
                    .andExpect(jsonPath("$.data.stickinessPercentage").value(12.5));
        }

        @Test
        @DisplayName("Get user activity: Fail - invalid date range returns 400 INVALID_DATE_RANGE")
        void testGetUserActivity_Fail_InvalidDateRange() throws Exception {
            LocalDate today = LocalDate.now();
            mockMvc.perform(get(BASE_URL + "/activity")
                            .param("from", today.toString())
                            .param("to", today.minusDays(1).toString())
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors[0].code").value("INVALID_DATE_RANGE"));
        }

        @Test
        @DisplayName("Get user activity: Fail - unauthenticated returns 403")
        void testGetUserActivity_Fail_Unauthenticated() throws Exception {
            mockMvc.perform(get(BASE_URL + "/activity"))
                    .andExpect(status().isForbidden());
        }
    }

    @Nested
    @DisplayName("getUserBreakdown")
    class GetUserBreakdownTests {

        @Test
        @DisplayName("Get user breakdown: Success - aggregates verification, active, active premium, and level distribution")
        void testGetUserBreakdown_Success() throws Exception {
            User lockedUnverified = persistUser("locked_unv", "locked_unv@elingo.test", Role.USER, false, false);
            Level level1 = levelRepository.findById((short) 1).orElseThrow();
            userXpRepository.save(UserXp.builder().user(regularUser).level(level1).totalXp(10).build());
            userXpRepository.save(UserXp.builder().user(lockedUnverified).level(level1).totalXp(0).build());

            PremiumPlan plan = premiumPlanRepository.save(PremiumPlan.builder()
                    .name("Monthly Pro")
                    .price(new BigDecimal("99000.00"))
                    .currency("VND")
                    .durationDays(30)
                    .isActive(true)
                    .build());
            // Active subscription
            userSubscriptionRepository.save(UserSubscription.builder()
                    .user(regularUser)
                    .plan(plan)
                    .status(SubscriptionStatus.ACTIVE)
                    .startAt(LocalDateTime.now().minusDays(1))
                    .endAt(LocalDateTime.now().plusDays(29))
                    .build());
            // Expired subscription should not count as active premium
            userSubscriptionRepository.save(UserSubscription.builder()
                    .user(lockedUnverified)
                    .plan(plan)
                    .status(SubscriptionStatus.ACTIVE)
                    .startAt(LocalDateTime.now().minusDays(40))
                    .endAt(LocalDateTime.now().minusDays(10))
                    .build());

            entityManager.flush();
            entityManager.clear();

            mockMvc.perform(get(BASE_URL + "/breakdown")
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.totalUsers").value(3))
                    .andExpect(jsonPath("$.data.verifiedCount").value(2))
                    .andExpect(jsonPath("$.data.verifiedPercentage").value(66.67))
                    .andExpect(jsonPath("$.data.activeCount").value(2))
                    .andExpect(jsonPath("$.data.activePercentage").value(66.67))
                    .andExpect(jsonPath("$.data.premiumCount").value(1))
                    .andExpect(jsonPath("$.data.premiumPercentage").value(33.33))
                    .andExpect(jsonPath("$.data.levelDistribution[0].key").value(1))
                    .andExpect(jsonPath("$.data.levelDistribution[0].value").value(2));

            verify(redisService).save(eq("admin:stats:users:breakdown:latest"), anyString(), anyLong());
        }

        @Test
        @DisplayName("Get user breakdown: Success - returns cached payload on Redis hit")
        void testGetUserBreakdown_Success_RedisCacheHit() throws Exception {
            UserStatsResponses.UserBreakdownResponse cached = new UserStatsResponses.UserBreakdownResponse(
                    500L, 400L, 80.0, 490L, 98.0, 50L, 10.0, List.of(), LocalDateTime.now()
            );
            when(redisService.get("admin:stats:users:breakdown:latest"))
                    .thenReturn(objectMapper.writeValueAsString(cached));

            mockMvc.perform(get(BASE_URL + "/breakdown")
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.totalUsers").value(500))
                    .andExpect(jsonPath("$.data.premiumCount").value(50));
        }

        @Test
        @DisplayName("Get user breakdown: Fail - regular USER returns 403 UNAUTHORIZED")
        void testGetUserBreakdown_Fail_ForbiddenForRegularUser() throws Exception {
            mockMvc.perform(get(BASE_URL + "/breakdown")
                            .header("Authorization", "Bearer " + userToken))
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.errors[0].code").value("UNAUTHORIZED"));
        }

        @Test
        @DisplayName("Get user breakdown: Fail - invalid JWT returns 401 UNAUTHENTICATED")
        void testGetUserBreakdown_Fail_InvalidToken() throws Exception {
            mockMvc.perform(get(BASE_URL + "/breakdown")
                            .header("Authorization", "Bearer bad.token"))
                    .andExpect(status().isUnauthorized())
                    .andExpect(jsonPath("$.errors[0].code").value("UNAUTHENTICATED"));
        }
    }
}
