package com.elingo.admin.community.comment;

import com.elingo.BaseIntegrationTest;
import com.elingo.admin.audit.entity.AdminAuditAction;
import com.elingo.admin.audit.entity.AdminAuditLog;
import com.elingo.admin.audit.entity.AdminAuditTargetType;
import com.elingo.admin.audit.repository.AdminAuditRepository;
import com.elingo.auth.service.JwtService;
import com.elingo.common.event.FileDeletedEvent;
import com.elingo.community.entity.Comment;
import com.elingo.community.entity.Post;
import com.elingo.community.entity.PostGroup;
import com.elingo.community.entity.PostStatus;
import com.elingo.community.repository.CommentRepository;
import com.elingo.community.repository.PostGroupRepository;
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

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@RecordApplicationEvents
public class AdminCommunityCommentIntegrationTest extends BaseIntegrationTest {

    private static final String BASE_URL = "/admin/community/comments";
    private static final String DEFAULT_PASSWORD = "Password123@";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PostGroupRepository postGroupRepository;

    @Autowired
    private PostRepository postRepository;

    @Autowired
    private CommentRepository commentRepository;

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
    private Post post;

    @BeforeEach
    void setUp() {
        adminUser = persistUser("admin_comm_cmt", "admin_comm_cmt@elingo.test", Role.ADMIN);
        adminToken = jwtService.generateAccessToken(adminUser.getId().toString(), adminUser.getRole().name());

        authorUser = persistUser("author_comm_cmt", "author_comm_cmt@elingo.test", Role.USER);
        userToken = jwtService.generateAccessToken(authorUser.getId().toString(), authorUser.getRole().name());

        group = postGroupRepository.save(PostGroup.builder()
                .groupName("Grammar Q&A")
                .description("Questions and answers")
                .build());

        post = postRepository.save(Post.builder()
                .user(authorUser)
                .group(group)
                .title("How to use conditionals?")
                .content("Sample content")
                .status(PostStatus.PUBLISHED)
                .commentCount(0)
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

    private Comment persistComment(Post targetPost, User user, Comment parent, String content, String imageUrl) {
        Comment saved = commentRepository.save(Comment.builder()
                .post(targetPost)
                .user(user)
                .parentComment(parent)
                .content(content)
                .imageUrl(imageUrl)
                .build());
        targetPost.setCommentCount(targetPost.getCommentCount() + 1);
        postRepository.save(targetPost);
        return saved;
    }

    private List<AdminAuditLog> findCommentAudits(Long commentId) {
        return adminAuditRepository.findAll().stream()
                .filter(log -> log.getTargetType() == AdminAuditTargetType.COMMENT
                        && String.valueOf(commentId).equals(log.getTargetId()))
                .toList();
    }

    // ─────────────────────── searchComments ───────────────────────

    @Nested
    @DisplayName("searchComments")
    class SearchCommentsTests {

        @Test
        @DisplayName("Search comments: Success - filters by postId, userId, parentCommentId, keyword with pagination")
        void testSearchComments_Success_CombinedFilters() throws Exception {
            User otherUser = persistUser("other_cmt_user", "other_cmt@elingo.test", Role.USER);
            Comment parent = persistComment(post, authorUser, null, "Parent comment", null);
            Comment matchedReply = persistComment(post, otherUser, parent, "This contains SPAM link", null);
            persistComment(post, authorUser, parent, "Normal reply", null);

            entityManager.flush();
            entityManager.clear();

            mockMvc.perform(get(BASE_URL)
                            .param("postId", post.getId().toString())
                            .param("userId", otherUser.getId().toString())
                            .param("parentCommentId", parent.getId().toString())
                            .param("keyword", "spam")
                            .param("page", "1")
                            .param("size", "10")
                            .param("sort", "id,asc")
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.page").value(1))
                    .andExpect(jsonPath("$.data.content", hasSize(1)))
                    .andExpect(jsonPath("$.data.content[0].id").value(matchedReply.getId()))
                    .andExpect(jsonPath("$.data.content[0].content").value("This contains SPAM link"))
                    .andExpect(jsonPath("$.data.content[0].parentCommentId").value(parent.getId()));
        }

        @Test
        @DisplayName("Search comments: Success - returns replyCount for parent comments")
        void testSearchComments_Success_IncludesReplyCount() throws Exception {
            Comment parent = persistComment(post, authorUser, null, "Root comment", null);
            persistComment(post, authorUser, parent, "Reply 1", null);
            persistComment(post, authorUser, parent, "Reply 2", null);

            entityManager.flush();
            entityManager.clear();

            mockMvc.perform(get(BASE_URL)
                            .param("keyword", "Root comment")
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.content", hasSize(1)))
                    .andExpect(jsonPath("$.data.content[0].id").value(parent.getId()))
                    .andExpect(jsonPath("$.data.content[0].replyCount").value(2));
        }

        @Test
        @DisplayName("Search comments: Fail - keyword exceeding 100 chars returns 400 KEYWORD_INVALID")
        void testSearchComments_Fail_KeywordTooLong() throws Exception {
            mockMvc.perform(get(BASE_URL)
                            .param("keyword", "a".repeat(101))
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors[0].code").value("KEYWORD_INVALID"));
        }

        @Test
        @DisplayName("Search comments: Fail - disallowed sort field returns 400 INVALID_SORT")
        void testSearchComments_Fail_InvalidSort() throws Exception {
            mockMvc.perform(get(BASE_URL)
                            .param("sort", "content,asc")
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors[0].code").value("INVALID_SORT"));
        }

        @Test
        @DisplayName("Search comments: Fail - security checks return 403/401")
        void testSearchComments_Fail_Security() throws Exception {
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

    // ─────────────────────── getCommentById ───────────────────────

    @Nested
    @DisplayName("getCommentById")
    class GetCommentByIdTests {

        @Test
        @DisplayName("Get comment detail: Success - returns comment even when parent post is PENDING/REJECTED")
        void testGetCommentById_Success_OnUnpublishedPost() throws Exception {
            Post pendingPost = postRepository.save(Post.builder()
                    .user(authorUser)
                    .group(group)
                    .title("Unpublished Post")
                    .content("Pending content")
                    .status(PostStatus.PENDING)
                    .commentCount(0)
                    .build());
            Comment root = persistComment(pendingPost, authorUser, null, "Parent on pending post", null);
            Comment reply = persistComment(pendingPost, authorUser, root, "Reply detail", null);

            entityManager.flush();
            entityManager.clear();

            mockMvc.perform(get(BASE_URL + "/{commentId}", reply.getId())
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.id").value(reply.getId()))
                    .andExpect(jsonPath("$.data.content").value("Reply detail"))
                    .andExpect(jsonPath("$.data.parentCommentId").value(root.getId()))
                    .andExpect(jsonPath("$.data.post.id").value(pendingPost.getId()))
                    .andExpect(jsonPath("$.data.post.status").value("PENDING"));
        }

        @Test
        @DisplayName("Get comment detail: Fail - non-positive ID returns 400 INVALID_REQUEST")
        void testGetCommentById_Fail_InvalidId() throws Exception {
            mockMvc.perform(get(BASE_URL + "/{commentId}", 0L)
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors[0].code").value("INVALID_REQUEST"));
        }

        @Test
        @DisplayName("Get comment detail: Fail - not found returns 404 COMMENT_NOT_FOUND")
        void testGetCommentById_Fail_NotFound() throws Exception {
            mockMvc.perform(get(BASE_URL + "/{commentId}", 999999L)
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.errors[0].code").value("COMMENT_NOT_FOUND"));
        }
    }

    // ─────────────────────── getCommentReplies ───────────────────────

    @Nested
    @DisplayName("getCommentReplies")
    class GetCommentRepliesTests {

        @Test
        @DisplayName("Get comment replies: Success - returns paginated direct replies")
        void testGetCommentReplies_Success() throws Exception {
            Comment parent = persistComment(post, authorUser, null, "Parent comment", null);
            Comment r1 = persistComment(post, authorUser, parent, "First reply", null);
            Comment r2 = persistComment(post, authorUser, parent, "Second reply", null);

            entityManager.flush();
            entityManager.clear();

            mockMvc.perform(get(BASE_URL + "/{commentId}/replies", parent.getId())
                            .param("sort", "id,asc")
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.content", hasSize(2)))
                    .andExpect(jsonPath("$.data.content[0].id").value(r1.getId()))
                    .andExpect(jsonPath("$.data.content[1].id").value(r2.getId()));
        }

        @Test
        @DisplayName("Get comment replies: Fail - parent comment not found returns 404 COMMENT_NOT_FOUND")
        void testGetCommentReplies_Fail_NotFound() throws Exception {
            mockMvc.perform(get(BASE_URL + "/{commentId}/replies", 999999L)
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.errors[0].code").value("COMMENT_NOT_FOUND"));
        }

        @Test
        @DisplayName("Get comment replies: Fail - disallowed sort returns 400 INVALID_SORT")
        void testGetCommentReplies_Fail_InvalidSort() throws Exception {
            Comment parent = persistComment(post, authorUser, null, "Parent comment", null);

            mockMvc.perform(get(BASE_URL + "/{commentId}/replies", parent.getId())
                            .param("sort", "likeCount,desc")
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors[0].code").value("INVALID_SORT"));
        }
    }

    // ─────────────────────── deleteComment ───────────────────────

    @Nested
    @DisplayName("deleteComment")
    class DeleteCommentTests {

        @Test
        @DisplayName("Delete comment: Success - hard-deletes comment and replies, decrements post commentCount, emits FileDeletedEvent, records audit")
        void testDeleteComment_Success_CascadeWithImages() throws Exception {
            Comment parent = persistComment(post, authorUser, null, "Parent abusive", "uploads/1/p.png");
            Comment reply = persistComment(post, authorUser, parent, "Child abusive", "uploads/1/c.png");
            Comment unrelated = persistComment(post, authorUser, null, "Keep me", null);

            entityManager.flush();
            entityManager.clear();

            String reason = "Abusive spam thread";
            mockMvc.perform(delete(BASE_URL + "/{commentId}", parent.getId())
                            .param("reason", reason)
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true));

            entityManager.flush();
            entityManager.clear();

            assertThat(commentRepository.findById(parent.getId())).isEmpty();
            assertThat(commentRepository.findById(reply.getId())).isEmpty();
            assertThat(commentRepository.findById(unrelated.getId())).isPresent();

            Post updatedPost = postRepository.findById(post.getId()).orElseThrow();
            assertThat(updatedPost.getCommentCount()).isEqualTo(1);

            List<FileDeletedEvent> deletedEvents = applicationEvents.stream(FileDeletedEvent.class).toList();
            assertThat(deletedEvents).hasSize(1);
            assertThat(deletedEvents.getFirst().fileKeys()).containsExactlyInAnyOrder("uploads/1/p.png", "uploads/1/c.png");

            List<AdminAuditLog> audits = findCommentAudits(parent.getId());
            assertThat(audits).hasSize(1);
            assertThat(audits.getFirst().getAction()).isEqualTo(AdminAuditAction.COMMENT_DELETE);
            assertThat(audits.getFirst().getAdminId()).isEqualTo(adminUser.getId());
            assertThat(audits.getFirst().getDetail()).isEqualTo(reason);
        }

        @Test
        @DisplayName("Delete comment: Fail - blank reason returns 400 INVALID_REQUEST")
        void testDeleteComment_Fail_BlankReason() throws Exception {
            Comment comment = persistComment(post, authorUser, null, "Some comment", null);

            mockMvc.perform(delete(BASE_URL + "/{commentId}", comment.getId())
                            .param("reason", "   ")
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors[0].code").value("INVALID_REQUEST"));

            assertThat(commentRepository.findById(comment.getId())).isPresent();
            assertThat(findCommentAudits(comment.getId())).isEmpty();
        }

        @Test
        @DisplayName("Delete comment: Fail - not found returns 404 COMMENT_NOT_FOUND")
        void testDeleteComment_Fail_NotFound() throws Exception {
            mockMvc.perform(delete(BASE_URL + "/{commentId}", 999999L)
                            .param("reason", "Spam")
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.errors[0].code").value("COMMENT_NOT_FOUND"));
        }

        @Test
        @DisplayName("Delete comment: Fail - regular USER role returns 403 UNAUTHORIZED")
        void testDeleteComment_Fail_ForbiddenForRegularUser() throws Exception {
            Comment comment = persistComment(post, authorUser, null, "Protected", null);

            mockMvc.perform(delete(BASE_URL + "/{commentId}", comment.getId())
                            .param("reason", "User try")
                            .header("Authorization", "Bearer " + userToken))
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.errors[0].code").value("UNAUTHORIZED"));

            assertThat(commentRepository.findById(comment.getId())).isPresent();
        }
    }
}
