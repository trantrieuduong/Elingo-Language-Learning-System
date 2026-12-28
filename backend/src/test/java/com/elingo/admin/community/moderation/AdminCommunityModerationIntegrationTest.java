package com.elingo.admin.community.moderation;

import com.elingo.BaseIntegrationTest;
import com.elingo.admin.audit.entity.AdminAuditAction;
import com.elingo.admin.audit.entity.AdminAuditLog;
import com.elingo.admin.audit.entity.AdminAuditTargetType;
import com.elingo.admin.audit.repository.AdminAuditRepository;
import com.elingo.admin.community.moderation.dto.request.ApprovePostRequest;
import com.elingo.admin.community.moderation.dto.request.RejectPostRequest;
import com.elingo.auth.service.JwtService;
import com.elingo.common.event.PostModeratedEvent;
import com.elingo.community.entity.MediaType;
import com.elingo.community.entity.ModerationAction;
import com.elingo.community.entity.ModerationActorType;
import com.elingo.community.entity.Post;
import com.elingo.community.entity.PostGroup;
import com.elingo.community.entity.PostMedia;
import com.elingo.community.entity.PostModerationLog;
import com.elingo.community.entity.PostStatus;
import com.elingo.community.repository.PostGroupRepository;
import com.elingo.community.repository.PostModerationLogRepository;
import com.elingo.community.repository.PostRepository;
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
import org.springframework.test.context.event.ApplicationEvents;
import org.springframework.test.context.event.RecordApplicationEvents;
import org.springframework.test.web.servlet.MockMvc;
import tools.jackson.databind.ObjectMapper;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@RecordApplicationEvents
public class AdminCommunityModerationIntegrationTest extends BaseIntegrationTest {

    private static final String BASE_URL = "/admin/community/moderation";
    private static final String DEFAULT_PASSWORD = "Password123@";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PostGroupRepository postGroupRepository;

    @Autowired
    private PostRepository postRepository;

    @Autowired
    private PostModerationLogRepository postModerationLogRepository;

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
    private User authorUser;
    private String userToken;
    private PostGroup group;

    @BeforeEach
    void setUp() {
        adminUser = persistUser("admin_mod_mgr", "admin_mod_mgr@elingo.test", Role.ADMIN);
        adminToken = jwtService.generateAccessToken(adminUser.getId().toString(), adminUser.getRole().name());

        authorUser = persistUser("author_mod_user", "author_mod_user@elingo.test", Role.USER);
        userToken = jwtService.generateAccessToken(authorUser.getId().toString(), authorUser.getRole().name());

        group = postGroupRepository.save(PostGroup.builder()
                .groupName("General Discussion")
                .description("Community posts")
                .build());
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

    private Post persistPost(User user, String title, PostStatus status, boolean withMedia) {
        Post post = Post.builder()
                .user(user)
                .group(group)
                .title(title)
                .content("Body for " + title)
                .status(status)
                .build();
        if (withMedia) {
            post.getMedias().add(PostMedia.builder()
                    .post(post)
                    .mediaType(MediaType.IMAGE)
                    .mediaUrl("uploads/1/img.png")
                    .order(0)
                    .build());
        }
        return postRepository.save(post);
    }

    private PostModerationLog persistModerationLog(Post post, ModerationActorType actorType, User actor,
                                                   ModerationAction action, String aiLabel, String note) {
        return postModerationLogRepository.save(PostModerationLog.builder()
                .post(post)
                .actorType(actorType)
                .actor(actor)
                .action(action)
                .aiLabel(aiLabel)
                .aiScore(aiLabel != null ? new BigDecimal("0.6200") : null)
                .note(note)
                .build());
    }

    private List<AdminAuditLog> findPostAudits(Long postId) {
        return adminAuditRepository.findAll().stream()
                .filter(log -> log.getTargetType() == AdminAuditTargetType.POST
                        && String.valueOf(postId).equals(log.getTargetId()))
                .toList();
    }

    // ─────────────────────── searchPosts ───────────────────────

    @Nested
    @DisplayName("searchPosts")
    class SearchPostsTests {

        @Test
        @DisplayName("Search moderation posts: Success - combined filters include media and latest moderation log")
        void testSearchPosts_Success_CombinedFilters() throws Exception {
            Post target = persistPost(authorUser, "Flagged Grammar Post", PostStatus.NEEDS_REVIEW, true);
            persistModerationLog(target, ModerationActorType.AI, null, ModerationAction.FLAG_FOR_REVIEW, "SPAM", "Score 0.62");
            persistPost(authorUser, "Published Unrelated", PostStatus.PUBLISHED, false);

            entityManager.flush();
            entityManager.clear();

            LocalDate today = LocalDate.now();
            mockMvc.perform(get(BASE_URL + "/posts")
                            .param("status", "NEEDS_REVIEW")
                            .param("groupId", group.getId().toString())
                            .param("userId", authorUser.getId().toString())
                            .param("keyword", "flagged")
                            .param("createdFrom", today.minusDays(1).toString())
                            .param("createdTo", today.plusDays(1).toString())
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.page").value(1))
                    .andExpect(jsonPath("$.data.content", hasSize(1)))
                    .andExpect(jsonPath("$.data.content[0].id").value(target.getId()))
                    .andExpect(jsonPath("$.data.content[0].status").value("NEEDS_REVIEW"))
                    .andExpect(jsonPath("$.data.content[0].medias", hasSize(1)))
                    .andExpect(jsonPath("$.data.content[0].latestModeration.action").value("FLAG_FOR_REVIEW"));
        }

        @Test
        @DisplayName("Search moderation posts: Fail - invalid date range returns 400 INVALID_DATE_RANGE")
        void testSearchPosts_Fail_InvalidDateRange() throws Exception {
            LocalDate today = LocalDate.now();
            mockMvc.perform(get(BASE_URL + "/posts")
                            .param("createdFrom", today.toString())
                            .param("createdTo", today.minusDays(1).toString())
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors[0].code").value("INVALID_DATE_RANGE"));
        }

        @Test
        @DisplayName("Search moderation posts: Fail - disallowed sort returns 400 INVALID_SORT")
        void testSearchPosts_Fail_InvalidSort() throws Exception {
            mockMvc.perform(get(BASE_URL + "/posts")
                            .param("sort", "title,asc")
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors[0].code").value("INVALID_SORT"));
        }

        @Test
        @DisplayName("Search moderation posts: Fail - security checks return 403/401")
        void testSearchPosts_Fail_Security() throws Exception {
            mockMvc.perform(get(BASE_URL + "/posts"))
                    .andExpect(status().isForbidden());

            mockMvc.perform(get(BASE_URL + "/posts")
                            .header("Authorization", "Bearer invalid.jwt.token"))
                    .andExpect(status().isUnauthorized())
                    .andExpect(jsonPath("$.errors[0].code").value("UNAUTHENTICATED"));

            mockMvc.perform(get(BASE_URL + "/posts")
                            .header("Authorization", "Bearer " + userToken))
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.errors[0].code").value("UNAUTHORIZED"));
        }
    }

    // ─────────────────────── getPostDetail ───────────────────────

    @Nested
    @DisplayName("getPostDetail")
    class GetPostDetailTests {

        @Test
        @DisplayName("Get post moderation detail: Success - returns post with media and moderation logs")
        void testGetPostDetail_Success() throws Exception {
            Post post = persistPost(authorUser, "Post With Logs", PostStatus.NEEDS_REVIEW, true);
            persistModerationLog(post, ModerationActorType.AI, null, ModerationAction.FLAG_FOR_REVIEW, "TOXIC", "Review");

            entityManager.flush();
            entityManager.clear();

            mockMvc.perform(get(BASE_URL + "/posts/{postId}", post.getId())
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.id").value(post.getId()))
                    .andExpect(jsonPath("$.data.medias", hasSize(1)))
                    .andExpect(jsonPath("$.data.moderationLogs", hasSize(1)))
                    .andExpect(jsonPath("$.data.moderationLogs[0].aiLabel").value("TOXIC"));
        }

        @Test
        @DisplayName("Get post moderation detail: Fail - non-positive ID returns 400 INVALID_REQUEST")
        void testGetPostDetail_Fail_InvalidId() throws Exception {
            mockMvc.perform(get(BASE_URL + "/posts/{postId}", 0L)
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors[0].code").value("INVALID_REQUEST"));
        }

        @Test
        @DisplayName("Get post moderation detail: Fail - not found returns 404 POST_NOT_FOUND")
        void testGetPostDetail_Fail_NotFound() throws Exception {
            mockMvc.perform(get(BASE_URL + "/posts/{postId}", 999999L)
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.errors[0].code").value("POST_NOT_FOUND"));
        }
    }

    // ─────────────────────── searchModerationLogs ───────────────────────

    @Nested
    @DisplayName("searchModerationLogs")
    class SearchModerationLogsTests {

        @Test
        @DisplayName("Search moderation logs: Success - filters by postId, actorType, action, aiLabel, and date range")
        void testSearchModerationLogs_Success() throws Exception {
            Post post = persistPost(authorUser, "Post For Logs", PostStatus.NEEDS_REVIEW, false);
            PostModerationLog matched = persistModerationLog(post, ModerationActorType.AI, null,
                    ModerationAction.FLAG_FOR_REVIEW, "SPAM", "AI flag");
            persistModerationLog(post, ModerationActorType.ADMIN, adminUser,
                    ModerationAction.MANUAL_APPROVE, null, "Looks fine");

            entityManager.flush();
            entityManager.clear();

            LocalDate today = LocalDate.now();
            mockMvc.perform(get(BASE_URL + "/logs")
                            .param("postId", post.getId().toString())
                            .param("actorType", "AI")
                            .param("action", "FLAG_FOR_REVIEW")
                            .param("aiLabel", "SPAM")
                            .param("createdFrom", today.minusDays(1).toString())
                            .param("createdTo", today.plusDays(1).toString())
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.content", hasSize(1)))
                    .andExpect(jsonPath("$.data.content[0].id").value(matched.getId()))
                    .andExpect(jsonPath("$.data.content[0].aiLabel").value("SPAM"));
        }

        @Test
        @DisplayName("Search moderation logs: Fail - disallowed sort returns 400 INVALID_SORT")
        void testSearchModerationLogs_Fail_InvalidSort() throws Exception {
            mockMvc.perform(get(BASE_URL + "/logs")
                            .param("sort", "aiScore,desc")
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors[0].code").value("INVALID_SORT"));
        }
    }

    // ─────────────────────── approvePost ───────────────────────

    @Nested
    @DisplayName("approvePost")
    class ApprovePostTests {

        @Test
        @DisplayName("Approve post: Success - transitions NEEDS_REVIEW to PUBLISHED, logs moderation, emits event, records audit")
        void testApprovePost_Success() throws Exception {
            Post post = persistPost(authorUser, "Pending Review", PostStatus.NEEDS_REVIEW, false);
            entityManager.flush();
            entityManager.clear();

            String note = "Verified safe content";
            mockMvc.perform(put(BASE_URL + "/posts/{postId}/approve", post.getId())
                            .header("Authorization", "Bearer " + adminToken)
                            .contentType(org.springframework.http.MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(new ApprovePostRequest(note))))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.id").value(post.getId()))
                    .andExpect(jsonPath("$.data.status").value("PUBLISHED"))
                    .andExpect(jsonPath("$.data.latestModeration.action").value("MANUAL_APPROVE"))
                    .andExpect(jsonPath("$.data.latestModeration.note").value(note));

            entityManager.flush();
            entityManager.clear();

            Post updated = postRepository.findById(post.getId()).orElseThrow();
            assertThat(updated.getStatus()).isEqualTo(PostStatus.PUBLISHED);

            List<PostModeratedEvent> events = applicationEvents.stream(PostModeratedEvent.class).toList();
            assertThat(events).hasSize(1);
            assertThat(events.getFirst().postId()).isEqualTo(post.getId());
            assertThat(events.getFirst().action()).isEqualTo(ModerationAction.MANUAL_APPROVE);

            List<AdminAuditLog> audits = findPostAudits(post.getId());
            assertThat(audits).hasSize(1);
            assertThat(audits.getFirst().getAction()).isEqualTo(AdminAuditAction.POST_APPROVE);
            assertThat(audits.getFirst().getDetail()).isEqualTo(note);
        }

        @Test
        @DisplayName("Approve post: Fail - already PUBLISHED returns 400 POST_ALREADY_MODERATED")
        void testApprovePost_Fail_AlreadyPublished() throws Exception {
            Post post = persistPost(authorUser, "Already Published", PostStatus.PUBLISHED, false);
            entityManager.flush();
            entityManager.clear();

            mockMvc.perform(put(BASE_URL + "/posts/{postId}/approve", post.getId())
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors[0].code").value("POST_ALREADY_MODERATED"));

            assertThat(findPostAudits(post.getId())).isEmpty();
        }

        @Test
        @DisplayName("Approve post: Fail - DELETED post returns 404 POST_NOT_FOUND")
        void testApprovePost_Fail_DeletedPost() throws Exception {
            Post post = persistPost(authorUser, "Deleted Post", PostStatus.DELETED, false);
            entityManager.flush();
            entityManager.clear();

            mockMvc.perform(put(BASE_URL + "/posts/{postId}/approve", post.getId())
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.errors[0].code").value("POST_NOT_FOUND"));
        }

        @Test
        @DisplayName("Approve post: Fail - regular USER role returns 403 UNAUTHORIZED")
        void testApprovePost_Fail_ForbiddenForRegularUser() throws Exception {
            Post post = persistPost(authorUser, "Needs Review", PostStatus.NEEDS_REVIEW, false);
            entityManager.flush();
            entityManager.clear();

            mockMvc.perform(put(BASE_URL + "/posts/{postId}/approve", post.getId())
                            .header("Authorization", "Bearer " + userToken))
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.errors[0].code").value("UNAUTHORIZED"));
        }
    }

    // ─────────────────────── rejectPost ───────────────────────

    @Nested
    @DisplayName("rejectPost")
    class RejectPostTests {

        @Test
        @DisplayName("Reject post: Success - transitions PUBLISHED to REJECTED, logs moderation, emits event, records audit")
        void testRejectPost_Success() throws Exception {
            Post post = persistPost(authorUser, "Spam Post", PostStatus.PUBLISHED, false);
            entityManager.flush();
            entityManager.clear();

            String reason = "Unsolicited promotional links";
            mockMvc.perform(put(BASE_URL + "/posts/{postId}/reject", post.getId())
                            .header("Authorization", "Bearer " + adminToken)
                            .contentType(org.springframework.http.MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(new RejectPostRequest(reason))))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.status").value("REJECTED"))
                    .andExpect(jsonPath("$.data.latestModeration.action").value("MANUAL_REJECT"))
                    .andExpect(jsonPath("$.data.latestModeration.note").value(reason));

            entityManager.flush();
            entityManager.clear();

            assertThat(postRepository.findById(post.getId()).orElseThrow().getStatus()).isEqualTo(PostStatus.REJECTED);
            assertThat(applicationEvents.stream(PostModeratedEvent.class).count()).isEqualTo(1);

            List<AdminAuditLog> audits = findPostAudits(post.getId());
            assertThat(audits).hasSize(1);
            assertThat(audits.getFirst().getAction()).isEqualTo(AdminAuditAction.POST_REJECT);
            assertThat(audits.getFirst().getDetail()).isEqualTo(reason);
        }

        @Test
        @DisplayName("Reject post: Fail - blank note returns 400 INVALID_REQUEST")
        void testRejectPost_Fail_BlankNote() throws Exception {
            Post post = persistPost(authorUser, "Needs Review", PostStatus.NEEDS_REVIEW, false);
            entityManager.flush();
            entityManager.clear();

            mockMvc.perform(put(BASE_URL + "/posts/{postId}/reject", post.getId())
                            .header("Authorization", "Bearer " + adminToken)
                            .contentType(org.springframework.http.MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(new RejectPostRequest("  "))))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors[0].code").value("INVALID_REQUEST"));

            assertThat(findPostAudits(post.getId())).isEmpty();
        }

        @Test
        @DisplayName("Reject post: Fail - already REJECTED returns 400 POST_ALREADY_MODERATED")
        void testRejectPost_Fail_AlreadyRejected() throws Exception {
            Post post = persistPost(authorUser, "Already Rejected", PostStatus.REJECTED, false);
            entityManager.flush();
            entityManager.clear();

            mockMvc.perform(put(BASE_URL + "/posts/{postId}/reject", post.getId())
                            .header("Authorization", "Bearer " + adminToken)
                            .contentType(org.springframework.http.MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(new RejectPostRequest("Already rejected"))))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors[0].code").value("POST_ALREADY_MODERATED"));
        }
    }
}
