package com.elingo.admin.gamification;

import com.elingo.BaseIntegrationTest;
import com.elingo.admin.audit.entity.AdminAuditAction;
import com.elingo.admin.audit.entity.AdminAuditLog;
import com.elingo.admin.audit.entity.AdminAuditTargetType;
import com.elingo.admin.audit.repository.AdminAuditRepository;
import com.elingo.auth.service.JwtService;
import com.elingo.common.event.FileDeletedEvent;
import com.elingo.common.event.SystemFileAttachedEvent;
import com.elingo.gamification.catalog.BadgeCatalog;
import com.elingo.gamification.dto.request.BadgeRequest;
import com.elingo.gamification.entity.Badge;
import com.elingo.gamification.entity.BadgeConditionType;
import com.elingo.gamification.entity.UserBadge;
import com.elingo.gamification.repository.BadgeRepository;
import com.elingo.gamification.repository.UserBadgeRepository;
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

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.containsInAnyOrder;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@RecordApplicationEvents
public class AdminBadgeIntegrationTest extends BaseIntegrationTest {

    private static final String BASE_URL = "/admin/gamification/badges";
    private static final String CONDITION_TYPES_URL = BASE_URL + "/condition-types";
    private static final String CDN_URL = "https://cdn.test.elingo.com";
    private static final String DEFAULT_PASSWORD = "Password123@";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private BadgeRepository badgeRepository;

    @Autowired
    private UserBadgeRepository userBadgeRepository;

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
    private User regularUser;
    private String userToken;

    @BeforeEach
    void setUp() {
        badgeCatalog.reload();

        adminUser = persistUser("admin_badge_mgr", "admin_badge_mgr@elingo.test", Role.ADMIN);
        adminToken = jwtService.generateAccessToken(adminUser.getId().toString(), adminUser.getRole().name());

        regularUser = persistUser("user_badge_viewer", "user_badge_viewer@elingo.test", Role.USER);
        userToken = jwtService.generateAccessToken(regularUser.getId().toString(), regularUser.getRole().name());
    }

    @AfterTransaction
    void reloadCatalogAfterRollback() {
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

    private Badge persistBadge(String code, String name, BadgeConditionType type, int value, String iconUrl) {
        return badgeRepository.save(Badge.builder()
                .code(code)
                .name(name)
                .description("Description for " + code)
                .iconUrl(iconUrl)
                .conditionType(type)
                .conditionValue(value)
                .build());
    }

    private ResultActions performCreateBadge(Object body, String token) throws Exception {
        var req = post(BASE_URL)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(body));
        if (token != null) {
            req.header("Authorization", "Bearer " + token);
        }
        return mockMvc.perform(req);
    }

    private ResultActions performUpdateBadge(Long id, Object body, String token) throws Exception {
        var req = put(BASE_URL + "/{id}", id)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(body));
        if (token != null) {
            req.header("Authorization", "Bearer " + token);
        }
        return mockMvc.perform(req);
    }

    private List<AdminAuditLog> findBadgeAudits(Long badgeId) {
        return adminAuditRepository.findAll().stream()
                .filter(log -> log.getTargetType() == AdminAuditTargetType.BADGE
                        && String.valueOf(badgeId).equals(log.getTargetId()))
                .toList();
    }

    // ─────────────────────── getAllBadges & conditionTypes ───────────────────────

    @Nested
    @DisplayName("getAllBadgesAndConditionTypes")
    class GetAllBadgesTests {

        @Test
        @DisplayName("Get all badges: Success - returns all badges and supports conditionType filter")
        void testGetAllBadges_Success_WithAndWithoutFilter() throws Exception {
            persistBadge("streak-7", "7-Day Streak", BadgeConditionType.STREAK_DAYS, 7, "system/badges/s7.png");
            persistBadge("xp-500", "500 XP", BadgeConditionType.TOTAL_XP, 500, null);

            mockMvc.perform(get(BASE_URL)
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data", hasSize(2)))
                    .andExpect(jsonPath("$.data[?(@.code=='streak-7')].iconUrl")
                            .value(contains(CDN_URL + "/system/badges/s7.png")));

            mockMvc.perform(get(BASE_URL)
                            .param("conditionType", "TOTAL_XP")
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data", hasSize(1)))
                    .andExpect(jsonPath("$.data[0].code").value("xp-500"));
        }

        @Test
        @DisplayName("Get all badges: Fail - invalid conditionType returns 400 PARAM_TYPE_MISMATCH")
        void testGetAllBadges_Fail_InvalidConditionType() throws Exception {
            mockMvc.perform(get(BASE_URL)
                            .param("conditionType", "INVALID_TYPE")
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors[0].code").value("PARAM_TYPE_MISMATCH"));
        }

        @Test
        @DisplayName("Get condition types: Success - returns all BadgeConditionType values")
        void testGetConditionTypes_Success() throws Exception {
            mockMvc.perform(get(CONDITION_TYPES_URL)
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data", hasSize(BadgeConditionType.values().length)))
                    .andExpect(jsonPath("$.data", containsInAnyOrder(
                            "STREAK_DAYS", "TOTAL_XP", "BATTLE_WINS", "SEGMENT_COMPLETED", "WORDS_LEARNED"
                    )));
        }

        @Test
        @DisplayName("Get all badges: Fail - security checks return 403/401")
        void testGetAllBadges_Fail_Security() throws Exception {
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

    // ─────────────────────── getBadgeById ───────────────────────

    @Nested
    @DisplayName("getBadgeById")
    class GetBadgeByIdTests {

        @Test
        @DisplayName("Get badge by ID: Success - returns badge details")
        void testGetBadgeById_Success() throws Exception {
            Badge badge = persistBadge("battle-10", "Battle Winner", BadgeConditionType.BATTLE_WINS, 10, null);

            mockMvc.perform(get(BASE_URL + "/{id}", badge.getId())
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.id").value(badge.getId()))
                    .andExpect(jsonPath("$.data.code").value("battle-10"))
                    .andExpect(jsonPath("$.data.conditionType").value("BATTLE_WINS"))
                    .andExpect(jsonPath("$.data.conditionValue").value(10));
        }

        @Test
        @DisplayName("Get badge by ID: Fail - not found returns 404 BADGE_NOT_FOUND")
        void testGetBadgeById_Fail_NotFound() throws Exception {
            mockMvc.perform(get(BASE_URL + "/{id}", 999999L)
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.errors[0].code").value("BADGE_NOT_FOUND"));
        }
    }

    // ─────────────────────── createBadge ───────────────────────

    @Nested
    @DisplayName("createBadge")
    class CreateBadgeTests {

        @Test
        @DisplayName("Create badge: Success - normalizes code, promotes icon to system/badges, reloads catalog, emits event and audit")
        void testCreateBadge_Success() throws Exception {
            String verifiedIcon = "verified/" + adminUser.getId() + "/streak-30.png";
            BadgeRequest request = new BadgeRequest(
                    "  STREAK-30-DAYS  ",
                    "  30-Day Streak  ",
                    "Maintain a 30-day streak",
                    verifiedIcon,
                    BadgeConditionType.STREAK_DAYS,
                    30
            );

            String json = performCreateBadge(request, adminToken)
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.code").value("streak-30-days"))
                    .andExpect(jsonPath("$.data.name").value("30-Day Streak"))
                    .andExpect(jsonPath("$.data.iconUrl").value(CDN_URL + "/system/badges/streak-30.png"))
                    .andReturn()
                    .getResponse()
                    .getContentAsString();

            Long createdId = objectMapper.readTree(json).path("data").path("id").asLong();

            entityManager.flush();
            entityManager.clear();

            Badge saved = badgeRepository.findById(createdId).orElseThrow();
            assertThat(saved.getCode()).isEqualTo("streak-30-days");
            assertThat(saved.getIconUrl()).isEqualTo("system/badges/streak-30.png");

            assertThat(badgeCatalog.findByCode("streak-30-days")).isPresent();

            List<SystemFileAttachedEvent> attachedEvents = applicationEvents.stream(SystemFileAttachedEvent.class).toList();
            assertThat(attachedEvents).hasSize(1);
            assertThat(attachedEvents.getFirst().verifiedFileKey()).isEqualTo(verifiedIcon);
            assertThat(attachedEvents.getFirst().systemFileKey()).isEqualTo("system/badges/streak-30.png");

            List<AdminAuditLog> audits = findBadgeAudits(createdId);
            assertThat(audits).hasSize(1);
            assertThat(audits.getFirst().getAction()).isEqualTo(AdminAuditAction.BADGE_CREATE);
            assertThat(audits.getFirst().getAdminId()).isEqualTo(adminUser.getId());
        }

        @Test
        @DisplayName("Create badge: Fail - duplicate code returns 400 BADGE_CODE_EXISTED")
        void testCreateBadge_Fail_DuplicateCode() throws Exception {
            persistBadge("dup-code", "Existing", BadgeConditionType.TOTAL_XP, 100, null);

            BadgeRequest request = new BadgeRequest(
                    "DUP-CODE",
                    "Duplicate",
                    null,
                    null,
                    BadgeConditionType.TOTAL_XP,
                    200
            );

            performCreateBadge(request, adminToken)
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors[0].code").value("BADGE_CODE_EXISTED"));

            assertThat(adminAuditRepository.findAll()).isEmpty();
        }

        @Test
        @DisplayName("Create badge: Fail - non-image iconUrl returns 400 INVALID_FILE_TYPE")
        void testCreateBadge_Fail_InvalidMediaKind() throws Exception {
            BadgeRequest request = new BadgeRequest(
                    "bad-icon-badge",
                    "Bad Icon",
                    null,
                    "verified/1/sound.mp3",
                    BadgeConditionType.TOTAL_XP,
                    100
            );

            performCreateBadge(request, adminToken)
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors[0].field").value("iconUrl"))
                    .andExpect(jsonPath("$.errors[0].code").value("INVALID_FILE_TYPE"));
        }

        @Test
        @DisplayName("Create badge: Fail - iconUrl not in verified zone returns 400 INVALID_REQUEST")
        void testCreateBadge_Fail_IconNotInVerifiedZone() throws Exception {
            BadgeRequest request = new BadgeRequest(
                    "staging-icon-badge",
                    "Staging Icon",
                    null,
                    "staging/1/icon.png",
                    BadgeConditionType.TOTAL_XP,
                    100
            );

            performCreateBadge(request, adminToken)
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors[0].code").value("INVALID_REQUEST"));
        }
    }

    // ─────────────────────── updateBadge ───────────────────────

    @Nested
    @DisplayName("updateBadge")
    class UpdateBadgeTests {

        @Test
        @DisplayName("Update badge: Success - replaces icon, emits SystemFileAttachedEvent & FileDeletedEvent, reloads catalog, records audit")
        void testUpdateBadge_Success_ReplaceIcon() throws Exception {
            Badge badge = persistBadge("words-50", "50 Words", BadgeConditionType.WORDS_LEARNED, 50,
                    "system/badges/old-icon.png");

            String newVerifiedIcon = "verified/" + adminUser.getId() + "/new-icon.png";
            BadgeRequest request = new BadgeRequest(
                    "words-100",
                    "100 Words",
                    "Learn 100 words",
                    newVerifiedIcon,
                    BadgeConditionType.WORDS_LEARNED,
                    100
            );

            performUpdateBadge(badge.getId(), request, adminToken)
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.code").value("words-100"))
                    .andExpect(jsonPath("$.data.conditionValue").value(100))
                    .andExpect(jsonPath("$.data.iconUrl").value(CDN_URL + "/system/badges/new-icon.png"));

            entityManager.flush();
            entityManager.clear();

            Badge updated = badgeRepository.findById(badge.getId()).orElseThrow();
            assertThat(updated.getCode()).isEqualTo("words-100");
            assertThat(updated.getIconUrl()).isEqualTo("system/badges/new-icon.png");
            assertThat(badgeCatalog.findByCode("words-100")).isPresent();

            assertThat(applicationEvents.stream(SystemFileAttachedEvent.class).count()).isEqualTo(1);
            List<FileDeletedEvent> deletedEvents = applicationEvents.stream(FileDeletedEvent.class).toList();
            assertThat(deletedEvents).hasSize(1);
            assertThat(deletedEvents.getFirst().fileKeys()).containsExactly("system/badges/old-icon.png");

            List<AdminAuditLog> audits = findBadgeAudits(badge.getId());
            assertThat(audits).hasSize(1);
            assertThat(audits.getFirst().getAction()).isEqualTo(AdminAuditAction.BADGE_UPDATE);
        }

        @Test
        @DisplayName("Update badge: Fail - code already used by another badge returns 400 BADGE_CODE_EXISTED")
        void testUpdateBadge_Fail_DuplicateCode() throws Exception {
            persistBadge("existing-code", "Existing", BadgeConditionType.TOTAL_XP, 100, null);
            Badge target = persistBadge("target-code", "Target", BadgeConditionType.TOTAL_XP, 200, null);

            BadgeRequest request = new BadgeRequest(
                    "existing-code",
                    "Target",
                    null,
                    null,
                    BadgeConditionType.TOTAL_XP,
                    200
            );

            performUpdateBadge(target.getId(), request, adminToken)
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors[0].code").value("BADGE_CODE_EXISTED"));

            assertThat(findBadgeAudits(target.getId())).isEmpty();
        }
    }

    // ─────────────────────── deleteBadge ───────────────────────

    @Nested
    @DisplayName("deleteBadge")
    class DeleteBadgeTests {

        @Test
        @DisplayName("Delete badge: Success - deletes unused badge, emits FileDeletedEvent, reloads catalog, records audit")
        void testDeleteBadge_Success() throws Exception {
            Badge badge = persistBadge("delete-me", "Delete Me", BadgeConditionType.SEGMENT_COMPLETED, 5,
                    "system/badges/delete-me.png");
            badgeCatalog.reload();

            mockMvc.perform(delete(BASE_URL + "/{id}", badge.getId())
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true));

            entityManager.flush();
            entityManager.clear();

            assertThat(badgeRepository.findById(badge.getId())).isEmpty();
            assertThat(badgeCatalog.findById(badge.getId())).isEmpty();

            List<FileDeletedEvent> deletedEvents = applicationEvents.stream(FileDeletedEvent.class).toList();
            assertThat(deletedEvents).hasSize(1);
            assertThat(deletedEvents.getFirst().fileKeys()).containsExactly("system/badges/delete-me.png");

            List<AdminAuditLog> audits = findBadgeAudits(badge.getId());
            assertThat(audits).hasSize(1);
            assertThat(audits.getFirst().getAction()).isEqualTo(AdminAuditAction.BADGE_DELETE);
        }

        @Test
        @DisplayName("Delete badge: Fail - badge already earned by user returns 400 BADGE_IN_USE")
        void testDeleteBadge_Fail_InUse() throws Exception {
            Badge badge = persistBadge("earned-badge", "Earned", BadgeConditionType.TOTAL_XP, 100, null);
            userBadgeRepository.save(UserBadge.builder()
                    .user(regularUser)
                    .badge(badge)
                    .build());

            mockMvc.perform(delete(BASE_URL + "/{id}", badge.getId())
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors[0].code").value("BADGE_IN_USE"));

            assertThat(badgeRepository.findById(badge.getId())).isPresent();
            assertThat(findBadgeAudits(badge.getId())).isEmpty();
        }

        @Test
        @DisplayName("Delete badge: Fail - not found returns 404 BADGE_NOT_FOUND")
        void testDeleteBadge_Fail_NotFound() throws Exception {
            mockMvc.perform(delete(BASE_URL + "/{id}", 999999L)
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.errors[0].code").value("BADGE_NOT_FOUND"));
        }

        @Test
        @DisplayName("Delete badge: Fail - regular USER role returns 403 UNAUTHORIZED")
        void testDeleteBadge_Fail_ForbiddenForRegularUser() throws Exception {
            Badge badge = persistBadge("protected-badge", "Protected", BadgeConditionType.TOTAL_XP, 100, null);

            mockMvc.perform(delete(BASE_URL + "/{id}", badge.getId())
                            .header("Authorization", "Bearer " + userToken))
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.errors[0].code").value("UNAUTHORIZED"));

            assertThat(badgeRepository.findById(badge.getId())).isPresent();
        }
    }
}
