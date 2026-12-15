package com.elingo.admin.stats;

import com.elingo.BaseIntegrationTest;
import com.elingo.admin.stats.dto.response.CommunityStatsResponses;
import com.elingo.auth.service.JwtService;
import com.elingo.common.service.RedisService;
import com.elingo.community.entity.ModerationAction;
import com.elingo.community.entity.ModerationActorType;
import com.elingo.community.entity.Post;
import com.elingo.community.entity.PostGroup;
import com.elingo.community.entity.PostModerationLog;
import com.elingo.community.entity.PostStatus;
import com.elingo.community.repository.PostGroupRepository;
import com.elingo.community.repository.PostModerationLogRepository;
import com.elingo.community.repository.PostRepository;
import com.elingo.report.entity.Report;
import com.elingo.report.entity.ReportStatus;
import com.elingo.report.entity.ReportTargetType;
import com.elingo.report.repository.ReportRepository;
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

import static org.hamcrest.Matchers.hasSize;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

public class CommunityStatsIntegrationTest extends BaseIntegrationTest {

    private static final String BASE_URL = "/admin/stats/community";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private RedisService redisService;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PostGroupRepository postGroupRepository;

    @Autowired
    private PostRepository postRepository;

    @Autowired
    private PostModerationLogRepository postModerationLogRepository;

    @Autowired
    private ReportRepository reportRepository;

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

        adminUser = persistUser("admin_comm_stats", "admin_comm_stats@elingo.test", Role.ADMIN);
        adminToken = jwtService.generateAccessToken(adminUser.getId().toString(), adminUser.getRole().name());

        regularUser = persistUser("user_comm_stats", "user_comm_stats@elingo.test", Role.USER);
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

    private Post persistPost(PostGroup group, String title, PostStatus status) {
        return postRepository.save(Post.builder()
                .user(regularUser)
                .group(group)
                .title(title)
                .content("Sample community content")
                .status(status)
                .build());
    }

    /**
     * Luồng query DB thật của /social dùng native SQL DATE_FORMAT (MySQL),
     * nên trên H2 chỉ kiểm chứng tầng Security, Validation và Redis cache hit.
     */
    @Nested
    @DisplayName("getSocialStats")
    class GetSocialStatsTests {

        @Test
        @DisplayName("Get social stats: Success - returns cached payload on Redis hit")
        void testGetSocialStats_Success_RedisCacheHit() throws Exception {
            LocalDate today = LocalDate.now();
            String cacheKey = String.format("admin:stats:community:social:from=%s&to=%s&granularity=DAY", today, today);
            CommunityStatsResponses.SocialStatsResponse cached = new CommunityStatsResponses.SocialStatsResponse(
                    100L, 250L, 80L, List.of(), List.of(), List.of(), LocalDateTime.now()
            );
            when(redisService.get(cacheKey)).thenReturn(objectMapper.writeValueAsString(cached));

            mockMvc.perform(get(BASE_URL + "/social")
                            .param("from", today.toString())
                            .param("to", today.toString())
                            .param("granularity", "DAY")
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.totalPosts").value(100))
                    .andExpect(jsonPath("$.data.totalLikes").value(250));
        }

        @Test
        @DisplayName("Get social stats: Fail - invalid date range returns 400 INVALID_DATE_RANGE")
        void testGetSocialStats_Fail_InvalidDateRange() throws Exception {
            LocalDate today = LocalDate.now();
            mockMvc.perform(get(BASE_URL + "/social")
                            .param("from", today.toString())
                            .param("to", today.minusDays(1).toString())
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors[0].code").value("INVALID_DATE_RANGE"));
        }

        @Test
        @DisplayName("Get social stats: Fail - regular USER returns 403 UNAUTHORIZED")
        void testGetSocialStats_Fail_ForbiddenForRegularUser() throws Exception {
            mockMvc.perform(get(BASE_URL + "/social")
                            .header("Authorization", "Bearer " + userToken))
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.errors[0].code").value("UNAUTHORIZED"));
        }
    }

    @Nested
    @DisplayName("getModerationStats")
    class GetModerationStatsTests {

        @Test
        @DisplayName("Get moderation stats: Success - computes action breakdown, AI label shares, and backlog")
        void testGetModerationStats_Success() throws Exception {
            PostGroup group = postGroupRepository.save(PostGroup.builder()
                    .groupName("Grammar Q&A")
                    .description("Questions")
                    .build());

            Post p1 = persistPost(group, "Clean post", PostStatus.PUBLISHED);
            Post p2 = persistPost(group, "Spam post", PostStatus.REJECTED);
            Post p3 = persistPost(group, "Pending post", PostStatus.PENDING);
            Post p4 = persistPost(group, "Needs review post", PostStatus.NEEDS_REVIEW);

            postModerationLogRepository.save(PostModerationLog.builder()
                    .post(p1)
                    .actorType(ModerationActorType.AI)
                    .action(ModerationAction.AUTO_APPROVE)
                    .aiLabel("CLEAN")
                    .aiScore(new BigDecimal("0.0500"))
                    .build());
            postModerationLogRepository.save(PostModerationLog.builder()
                    .post(p2)
                    .actorType(ModerationActorType.AI)
                    .action(ModerationAction.AUTO_REJECT)
                    .aiLabel("SPAM")
                    .aiScore(new BigDecimal("0.9200"))
                    .build());
            postModerationLogRepository.save(PostModerationLog.builder()
                    .post(p4)
                    .actorType(ModerationActorType.AI)
                    .action(ModerationAction.FLAG_FOR_REVIEW)
                    .aiLabel("TOXIC")
                    .aiScore(new BigDecimal("0.6100"))
                    .build());
            postModerationLogRepository.save(PostModerationLog.builder()
                    .post(p1)
                    .actorType(ModerationActorType.ADMIN)
                    .actor(adminUser)
                    .action(ModerationAction.MANUAL_APPROVE)
                    .build());

            entityManager.flush();
            entityManager.clear();

            LocalDate today = LocalDate.now();
            mockMvc.perform(get(BASE_URL + "/moderation")
                            .param("from", today.minusDays(1).toString())
                            .param("to", today.plusDays(1).toString())
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.actions.autoApproveCount").value(1))
                    .andExpect(jsonPath("$.data.actions.autoRejectCount").value(1))
                    .andExpect(jsonPath("$.data.actions.flagForReviewCount").value(1))
                    .andExpect(jsonPath("$.data.actions.manualApproveCount").value(1))
                    .andExpect(jsonPath("$.data.actions.manualRejectCount").value(0))
                    .andExpect(jsonPath("$.data.actions.totalActions").value(4))
                    .andExpect(jsonPath("$.data.actions.automationRate").value(50.0))
                    .andExpect(jsonPath("$.data.aiLabelDistribution", hasSize(3)))
                    .andExpect(jsonPath("$.data.backlog.pendingCount").value(1))
                    .andExpect(jsonPath("$.data.backlog.needsReviewCount").value(1))
                    .andExpect(jsonPath("$.data.backlog.totalBacklog").value(2));

            verify(redisService).save(contains("admin:stats:community:moderation:"), anyString(), anyLong());
        }

        @Test
        @DisplayName("Get moderation stats: Fail - invalid date range returns 400 INVALID_DATE_RANGE")
        void testGetModerationStats_Fail_InvalidDateRange() throws Exception {
            LocalDate today = LocalDate.now();
            mockMvc.perform(get(BASE_URL + "/moderation")
                            .param("from", today.toString())
                            .param("to", today.minusDays(2).toString())
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors[0].code").value("INVALID_DATE_RANGE"));
        }

        @Test
        @DisplayName("Get moderation stats: Fail - regular USER returns 403 UNAUTHORIZED")
        void testGetModerationStats_Fail_ForbiddenForRegularUser() throws Exception {
            mockMvc.perform(get(BASE_URL + "/moderation")
                            .header("Authorization", "Bearer " + userToken))
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.errors[0].code").value("UNAUTHORIZED"));
        }
    }

    @Nested
    @DisplayName("getReportStats")
    class GetReportStatsTests {

        @Test
        @DisplayName("Get report stats: Success - computes status, target type, and resolution rate")
        void testGetReportStats_Success() throws Exception {
            reportRepository.save(Report.builder()
                    .reporter(regularUser)
                    .targetType(ReportTargetType.POST)
                    .targetId(101L)
                    .status(ReportStatus.RESOLVED)
                    .resolvedBy(adminUser)
                    .resolvedAt(LocalDateTime.now())
                    .build());
            reportRepository.save(Report.builder()
                    .reporter(regularUser)
                    .targetType(ReportTargetType.POST)
                    .targetId(102L)
                    .status(ReportStatus.REJECTED)
                    .resolvedBy(adminUser)
                    .resolvedAt(LocalDateTime.now())
                    .build());
            reportRepository.save(Report.builder()
                    .reporter(regularUser)
                    .targetType(ReportTargetType.COMMENT)
                    .targetId(201L)
                    .status(ReportStatus.PENDING)
                    .build());

            entityManager.flush();
            entityManager.clear();

            LocalDate today = LocalDate.now();
            mockMvc.perform(get(BASE_URL + "/reports")
                            .param("from", today.minusDays(1).toString())
                            .param("to", today.plusDays(1).toString())
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.totalReports").value(3))
                    .andExpect(jsonPath("$.data.pendingReports").value(1))
                    .andExpect(jsonPath("$.data.resolutionRate").value(66.67))
                    .andExpect(jsonPath("$.data.byStatus", hasSize(3)))
                    .andExpect(jsonPath("$.data.byTargetType", hasSize(2)));

            verify(redisService).save(contains("admin:stats:community:reports:"), anyString(), anyLong());
        }

        @Test
        @DisplayName("Get report stats: Fail - invalid date range returns 400 INVALID_DATE_RANGE")
        void testGetReportStats_Fail_InvalidDateRange() throws Exception {
            LocalDate today = LocalDate.now();
            mockMvc.perform(get(BASE_URL + "/reports")
                            .param("from", today.toString())
                            .param("to", today.minusDays(1).toString())
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors[0].code").value("INVALID_DATE_RANGE"));
        }

        @Test
        @DisplayName("Get report stats: Fail - unauthenticated returns 403")
        void testGetReportStats_Fail_Unauthenticated() throws Exception {
            mockMvc.perform(get(BASE_URL + "/reports"))
                    .andExpect(status().isForbidden());
        }
    }
}
