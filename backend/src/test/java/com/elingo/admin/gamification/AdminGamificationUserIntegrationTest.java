package com.elingo.admin.gamification;

import com.elingo.BaseIntegrationTest;
import com.elingo.admin.audit.entity.AdminAuditAction;
import com.elingo.admin.audit.entity.AdminAuditLog;
import com.elingo.admin.audit.entity.AdminAuditTargetType;
import com.elingo.admin.audit.repository.AdminAuditRepository;
import com.elingo.admin.gamification.dto.request.AdjustUserXpRequest;
import com.elingo.auth.service.JwtService;
import com.elingo.common.event.LevelUpEvent;
import com.elingo.gamification.catalog.BadgeCatalog;
import com.elingo.gamification.catalog.LevelCatalog;
import com.elingo.gamification.entity.Badge;
import com.elingo.gamification.entity.BadgeConditionType;
import com.elingo.gamification.entity.LearningStreak;
import com.elingo.gamification.entity.Level;
import com.elingo.gamification.entity.UserBadge;
import com.elingo.gamification.entity.UserXp;
import com.elingo.gamification.entity.XpEvent;
import com.elingo.gamification.entity.XpSource;
import com.elingo.gamification.repository.BadgeRepository;
import com.elingo.gamification.repository.LearningStreakRepository;
import com.elingo.gamification.repository.LevelRepository;
import com.elingo.gamification.repository.UserBadgeRepository;
import com.elingo.gamification.repository.UserXpRepository;
import com.elingo.gamification.repository.XpEventRepository;
import com.elingo.user.entity.Role;
import com.elingo.user.entity.User;
import com.elingo.user.repository.UserRepository;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Disabled;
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

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@RecordApplicationEvents
public class AdminGamificationUserIntegrationTest extends BaseIntegrationTest {

    private static final String BASE_URL = "/admin/gamification/users";
    private static final String DEFAULT_PASSWORD = "Password123@";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private LevelRepository levelRepository;

    @Autowired
    private UserXpRepository userXpRepository;

    @Autowired
    private XpEventRepository xpEventRepository;

    @Autowired
    private LearningStreakRepository learningStreakRepository;

    @Autowired
    private BadgeRepository badgeRepository;

    @Autowired
    private UserBadgeRepository userBadgeRepository;

    @Autowired
    private LevelCatalog levelCatalog;

    @Autowired
    private BadgeCatalog badgeCatalog;

    @Autowired
    private AdminAuditRepository adminAuditRepository;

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
    private User targetUser;
    private String userToken;
    private Level level1;
    private Level level2;

    @BeforeEach
    void setUp() {
        level1 = levelRepository.save(Level.builder().levelNo((short) 1).requiredXp(0).title("Beginner").build());
        level2 = levelRepository.save(Level.builder().levelNo((short) 2).requiredXp(100).title("Explorer").build());
        levelCatalog.reload();
        badgeCatalog.reload();

        adminUser = persistUser("admin_gami_mgr", "admin_gami_mgr@elingo.test", Role.ADMIN);
        adminToken = jwtService.generateAccessToken(adminUser.getId().toString(), adminUser.getRole().name());

        targetUser = persistUser("learner_gami", "learner_gami@elingo.test", Role.USER);
        userToken = jwtService.generateAccessToken(targetUser.getId().toString(), targetUser.getRole().name());
    }

    @AfterTransaction
    void reloadCatalogsAfterRollback() {
        levelCatalog.reload();
        badgeCatalog.reload();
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

    private ResultActions performAdjustXp(Long userId, Object body, String token) throws Exception {
        var req = post(BASE_URL + "/{userId}/xp-adjustments", userId)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(body));
        if (token != null) {
            req.header("Authorization", "Bearer " + token);
        }
        return mockMvc.perform(req);
    }

    private List<AdminAuditLog> findUserXpAudits(Long userId) {
        return adminAuditRepository.findAll().stream()
                .filter(log -> log.getTargetType() == AdminAuditTargetType.USER
                        && String.valueOf(userId).equals(log.getTargetId()))
                .toList();
    }

    // ─────────────────────── getUserGamificationProfile ───────────────────────

    @Nested
    @DisplayName("getUserGamificationProfile")
    class GetProfileTests {

        @Test
        @DisplayName("Get profile: Success - returns XP, level, streak, and earned badges")
        void testGetProfile_Success_WithFullData() throws Exception {
            userXpRepository.save(UserXp.builder()
                    .user(targetUser)
                    .totalXp(150)
                    .level(level2)
                    .lastXpAt(LocalDateTime.now())
                    .build());

            learningStreakRepository.save(LearningStreak.builder()
                    .user(targetUser)
                    .currentStreak(4)
                    .longestStreak(10)
                    .lastActiveDate(LocalDate.now())
                    .build());

            Badge badge = badgeRepository.save(Badge.builder()
                    .code("xp-100")
                    .name("100 XP")
                    .conditionType(BadgeConditionType.TOTAL_XP)
                    .conditionValue(100)
                    .build());
            userBadgeRepository.save(UserBadge.builder().user(targetUser).badge(badge).build());

            mockMvc.perform(get(BASE_URL + "/{userId}", targetUser.getId())
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.userId").value(targetUser.getId()))
                    .andExpect(jsonPath("$.data.totalXp").value(150))
                    .andExpect(jsonPath("$.data.levelNo").value(2))
                    .andExpect(jsonPath("$.data.levelTitle").value("Explorer"))
                    .andExpect(jsonPath("$.data.currentStreak").value(4))
                    .andExpect(jsonPath("$.data.longestStreak").value(10))
                    .andExpect(jsonPath("$.data.earnedBadgesCount").value(1))
                    .andExpect(jsonPath("$.data.earnedBadges", hasSize(1)))
                    .andExpect(jsonPath("$.data.earnedBadges[0].code").value("xp-100"));
        }

        @Test
        @DisplayName("Get profile: Success - returns defaults for user with no XP or streak rows")
        void testGetProfile_Success_DefaultsWhenEmpty() throws Exception {
            mockMvc.perform(get(BASE_URL + "/{userId}", targetUser.getId())
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.totalXp").value(0))
                    .andExpect(jsonPath("$.data.levelNo").value(1))
                    .andExpect(jsonPath("$.data.levelTitle").value("Beginner"))
                    .andExpect(jsonPath("$.data.currentStreak").value(0))
                    .andExpect(jsonPath("$.data.earnedBadgesCount").value(0));
        }

        @Test
        @DisplayName("Get profile: Fail - user not found returns 404 USER_NOT_FOUND")
        void testGetProfile_Fail_NotFound() throws Exception {
            mockMvc.perform(get(BASE_URL + "/{userId}", 999999L)
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.errors[0].code").value("USER_NOT_FOUND"));
        }

        @Test
        @DisplayName("Get profile: Fail - security checks return 403/401")
        void testGetProfile_Fail_Security() throws Exception {
            mockMvc.perform(get(BASE_URL + "/{userId}", targetUser.getId()))
                    .andExpect(status().isForbidden());

            mockMvc.perform(get(BASE_URL + "/{userId}", targetUser.getId())
                            .header("Authorization", "Bearer invalid.jwt.token"))
                    .andExpect(status().isUnauthorized())
                    .andExpect(jsonPath("$.errors[0].code").value("UNAUTHENTICATED"));

            mockMvc.perform(get(BASE_URL + "/{userId}", targetUser.getId())
                            .header("Authorization", "Bearer " + userToken))
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.errors[0].code").value("UNAUTHORIZED"));
        }
    }

    // ─────────────────────── getUserXpEvents ───────────────────────

    @Nested
    @DisplayName("getUserXpEvents")
    class GetXpEventsTests {

        @Test
        @DisplayName("Get XP events: Success - filters by source and date range with one-indexed pagination")
        void testGetXpEvents_Success_FilterAndPaginate() throws Exception {
            xpEventRepository.save(XpEvent.builder()
                    .user(targetUser)
                    .source(XpSource.DAILY_CHECKIN)
                    .amount(5)
                    .build());
            XpEvent adminEvent = xpEventRepository.save(XpEvent.builder()
                    .user(targetUser)
                    .source(XpSource.ADMIN_ADJUST)
                    .refId(adminUser.getId())
                    .amount(50)
                    .build());

            LocalDateTime from = LocalDateTime.now().minusDays(1);
            LocalDateTime to = LocalDateTime.now().plusDays(1);

            mockMvc.perform(get(BASE_URL + "/{userId}/xp-events", targetUser.getId())
                            .param("source", "ADMIN_ADJUST")
                            .param("from", from.toString())
                            .param("to", to.toString())
                            .param("page", "1")
                            .param("size", "10")
                            .param("sort", "createdAt,asc")
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.page").value(1))
                    .andExpect(jsonPath("$.data.content", hasSize(1)))
                    .andExpect(jsonPath("$.data.content[0].id").value(adminEvent.getId()))
                    .andExpect(jsonPath("$.data.content[0].source").value("ADMIN_ADJUST"))
                    .andExpect(jsonPath("$.data.content[0].amount").value(50));
        }

        @Test
        @DisplayName("Get XP events: Fail - disallowed sort property returns 400 INVALID_SORT")
        void testGetXpEvents_Fail_InvalidSort() throws Exception {
            mockMvc.perform(get(BASE_URL + "/{userId}/xp-events", targetUser.getId())
                            .param("sort", "amount,asc")
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors[0].code").value("INVALID_SORT"));
        }

        @Test
        @DisplayName("Get XP events: Fail - user not found returns 404 USER_NOT_FOUND")
        void testGetXpEvents_Fail_NotFound() throws Exception {
            mockMvc.perform(get(BASE_URL + "/{userId}/xp-events", 999999L)
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.errors[0].code").value("USER_NOT_FOUND"));
        }

        @Test
        @DisplayName("Get XP events: Fail - regular USER role returns 403 UNAUTHORIZED")
        void testGetXpEvents_Fail_ForbiddenForRegularUser() throws Exception {
            mockMvc.perform(get(BASE_URL + "/{userId}/xp-events", targetUser.getId())
                            .header("Authorization", "Bearer " + userToken))
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.errors[0].code").value("UNAUTHORIZED"));
        }
    }

    // ─────────────────────── adjustUserXp ───────────────────────

    @Nested
    @DisplayName("adjustUserXp")
    class AdjustUserXpTests {

        @Test
        @Disabled("H2 incompatibility: XpServiceImpl.adjustXpByAdmin calls UserXpRepository.insertIgnore using MySQL native INSERT IGNORE syntax")
        @DisplayName("Adjust XP: Success - adds XP, upgrades level, awards badge, emits LevelUpEvent, records audit")
        void testAdjustXp_Success_LevelUpAndBadgeAwarded() throws Exception {
            userXpRepository.save(UserXp.builder()
                    .user(targetUser)
                    .totalXp(20)
                    .level(level1)
                    .build());

            Badge xpBadge = badgeRepository.save(Badge.builder()
                    .code("xp-100-award")
                    .name("100 XP Award")
                    .conditionType(BadgeConditionType.TOTAL_XP)
                    .conditionValue(100)
                    .build());
            badgeCatalog.reload();

            AdjustUserXpRequest request = new AdjustUserXpRequest(100, "Bonus reward");

            performAdjustXp(targetUser.getId(), request, adminToken)
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.userId").value(targetUser.getId()))
                    .andExpect(jsonPath("$.data.previousXp").value(20))
                    .andExpect(jsonPath("$.data.adjustedAmount").value(100))
                    .andExpect(jsonPath("$.data.totalXp").value(120))
                    .andExpect(jsonPath("$.data.previousLevelNo").value(1))
                    .andExpect(jsonPath("$.data.currentLevelNo").value(2));

            entityManager.flush();
            entityManager.clear();

            UserXp updated = userXpRepository.findByIdWithLevel(targetUser.getId()).orElseThrow();
            assertThat(updated.getTotalXp()).isEqualTo(120);
            assertThat(updated.getLevel().getLevelNo()).isEqualTo((short) 2);

            List<XpEvent> events = xpEventRepository.findAll().stream()
                    .filter(e -> e.getUser().getId().equals(targetUser.getId()))
                    .toList();
            assertThat(events).hasSize(1);
            assertThat(events.getFirst().getSource()).isEqualTo(XpSource.ADMIN_ADJUST);
            assertThat(events.getFirst().getRefId()).isEqualTo(adminUser.getId());
            assertThat(events.getFirst().getAmount()).isEqualTo(100);

            assertThat(userBadgeRepository.findEarnedBadgeIdsByUserId(targetUser.getId()))
                    .contains(xpBadge.getId());
            assertThat(applicationEvents.stream(LevelUpEvent.class).count()).isEqualTo(1);

            List<AdminAuditLog> audits = findUserXpAudits(targetUser.getId());
            assertThat(audits).hasSize(1);
            assertThat(audits.getFirst().getAction()).isEqualTo(AdminAuditAction.USER_XP_ADJUST);
            assertThat(audits.getFirst().getDetail()).contains("amount=100", "Bonus reward");
        }

        @Test
        @Disabled("H2 incompatibility: XpServiceImpl.adjustXpByAdmin calls UserXpRepository.insertIgnore using MySQL native INSERT IGNORE syntax")
        @DisplayName("Adjust XP: Success - negative adjustment deducts XP and levels down")
        void testAdjustXp_Success_DeductAndLevelDown() throws Exception {
            userXpRepository.save(UserXp.builder()
                    .user(targetUser)
                    .totalXp(120)
                    .level(level2)
                    .build());

            AdjustUserXpRequest request = new AdjustUserXpRequest(-50, "Deduct farmed XP");

            performAdjustXp(targetUser.getId(), request, adminToken)
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.previousXp").value(120))
                    .andExpect(jsonPath("$.data.totalXp").value(70))
                    .andExpect(jsonPath("$.data.previousLevelNo").value(2))
                    .andExpect(jsonPath("$.data.currentLevelNo").value(1));

            entityManager.flush();
            entityManager.clear();

            UserXp updated = userXpRepository.findByIdWithLevel(targetUser.getId()).orElseThrow();
            assertThat(updated.getTotalXp()).isEqualTo(70);
            assertThat(updated.getLevel().getLevelNo()).isEqualTo((short) 1);
            assertThat(applicationEvents.stream(LevelUpEvent.class).count()).isZero();
        }

        @Test
        @Disabled("H2 incompatibility: XpServiceImpl.adjustXpByAdmin calls UserXpRepository.insertIgnore using MySQL native INSERT IGNORE syntax")
        @DisplayName("Adjust XP: Fail - deduction exceeding total XP returns 400 INSUFFICIENT_XP")
        void testAdjustXp_Fail_InsufficientXp() throws Exception {
            userXpRepository.save(UserXp.builder()
                    .user(targetUser)
                    .totalXp(30)
                    .level(level1)
                    .build());

            performAdjustXp(targetUser.getId(), new AdjustUserXpRequest(-50, "Over deduct"), adminToken)
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors[0].code").value("INSUFFICIENT_XP"));

            assertThat(findUserXpAudits(targetUser.getId())).isEmpty();
        }

        @Test
        @DisplayName("Adjust XP: Fail - zero amount returns 400 INVALID_XP_AMOUNT")
        void testAdjustXp_Fail_ZeroAmount() throws Exception {
            performAdjustXp(targetUser.getId(), new AdjustUserXpRequest(0, "No-op"), adminToken)
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors[0].code").value("INVALID_XP_AMOUNT"));
        }

        @Test
        @DisplayName("Adjust XP: Fail - blank reason returns 400 INVALID_XP_ADJUST_REASON")
        void testAdjustXp_Fail_BlankReason() throws Exception {
            performAdjustXp(targetUser.getId(), new AdjustUserXpRequest(10, "  "), adminToken)
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors[0].code").value("INVALID_XP_ADJUST_REASON"));
        }

        @Test
        @DisplayName("Adjust XP: Fail - user not found returns 404 USER_NOT_FOUND")
        void testAdjustXp_Fail_UserNotFound() throws Exception {
            performAdjustXp(999999L, new AdjustUserXpRequest(10, "Missing user"), adminToken)
                    .andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.errors[0].code").value("USER_NOT_FOUND"));
        }

        @Test
        @DisplayName("Adjust XP: Fail - regular USER role returns 403 UNAUTHORIZED")
        void testAdjustXp_Fail_ForbiddenForRegularUser() throws Exception {
            performAdjustXp(targetUser.getId(), new AdjustUserXpRequest(50, "Self boost"), userToken)
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.errors[0].code").value("UNAUTHORIZED"));

            assertThat(findUserXpAudits(targetUser.getId())).isEmpty();
        }
    }
}
