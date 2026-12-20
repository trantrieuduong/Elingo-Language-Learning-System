package com.elingo.admin.community.group;

import com.elingo.BaseIntegrationTest;
import com.elingo.admin.audit.entity.AdminAuditAction;
import com.elingo.admin.audit.entity.AdminAuditLog;
import com.elingo.admin.audit.entity.AdminAuditTargetType;
import com.elingo.admin.audit.repository.AdminAuditRepository;
import com.elingo.auth.service.JwtService;
import com.elingo.community.dto.request.AdminPostGroupRequest;
import com.elingo.community.entity.Post;
import com.elingo.community.entity.PostGroup;
import com.elingo.community.entity.PostStatus;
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
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import tools.jackson.databind.ObjectMapper;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

public class AdminCommunityGroupIntegrationTest extends BaseIntegrationTest {

    private static final String BASE_URL = "/admin/community/groups";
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
    private AdminAuditRepository adminAuditRepository;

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
        adminUser = persistUser("admin_grp_mgr", "admin_grp_mgr@elingo.test", Role.ADMIN);
        adminToken = jwtService.generateAccessToken(adminUser.getId().toString(), adminUser.getRole().name());

        regularUser = persistUser("user_grp_viewer", "user_grp_viewer@elingo.test", Role.USER);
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

    private PostGroup persistGroup(String name, String description) {
        return postGroupRepository.save(PostGroup.builder()
                .groupName(name)
                .description(description)
                .build());
    }

    private Post persistPost(PostGroup group, String title) {
        return postRepository.save(Post.builder()
                .user(regularUser)
                .group(group)
                .title(title)
                .content("Post content")
                .status(PostStatus.PUBLISHED)
                .build());
    }

    private List<AdminAuditLog> findGroupAudits(Long groupId) {
        return adminAuditRepository.findAll().stream()
                .filter(log -> log.getTargetType() == AdminAuditTargetType.POST_GROUP
                        && String.valueOf(groupId).equals(log.getTargetId()))
                .toList();
    }

    // ─────────────────────── searchGroups ───────────────────────

    @Nested
    @DisplayName("searchGroups")
    class SearchGroupsTests {

        @Test
        @DisplayName("Search groups: Success - filters by keyword and returns post counts with one-indexed page")
        void testSearchGroups_Success() throws Exception {
            PostGroup grammar = persistGroup("English Grammar", "Tips and exercises");
            persistGroup("Speaking Practice", "Daily speaking");
            persistPost(grammar, "Post 1");
            persistPost(grammar, "Post 2");

            entityManager.flush();
            entityManager.clear();

            mockMvc.perform(get(BASE_URL)
                            .param("keyword", "grammar")
                            .param("page", "1")
                            .param("size", "10")
                            .param("sort", "groupName,asc")
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.page").value(1))
                    .andExpect(jsonPath("$.data.content", hasSize(1)))
                    .andExpect(jsonPath("$.data.content[0].id").value(grammar.getId()))
                    .andExpect(jsonPath("$.data.content[0].groupName").value("English Grammar"))
                    .andExpect(jsonPath("$.data.content[0].postCount").value(2));
        }

        @Test
        @DisplayName("Search groups: Fail - keyword exceeding 100 chars returns 400 INVALID_REQUEST")
        void testSearchGroups_Fail_KeywordTooLong() throws Exception {
            mockMvc.perform(get(BASE_URL)
                            .param("keyword", "a".repeat(101))
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors[0].code").value("INVALID_REQUEST"));
        }

        @Test
        @DisplayName("Search groups: Fail - disallowed sort field returns 400 INVALID_SORT")
        void testSearchGroups_Fail_InvalidSort() throws Exception {
            mockMvc.perform(get(BASE_URL)
                            .param("sort", "description,asc")
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors[0].code").value("INVALID_SORT"));
        }

        @Test
        @DisplayName("Search groups: Fail - security checks return 403/401")
        void testSearchGroups_Fail_Security() throws Exception {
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

    // ─────────────────────── getGroupById ───────────────────────

    @Nested
    @DisplayName("getGroupById")
    class GetGroupByIdTests {

        @Test
        @DisplayName("Get group by ID: Success - returns group with post count")
        void testGetGroupById_Success() throws Exception {
            PostGroup group = persistGroup("IELTS Writing", "Essay feedback");
            persistPost(group, "Task 2 sample");

            entityManager.flush();
            entityManager.clear();

            mockMvc.perform(get(BASE_URL + "/{groupId}", group.getId())
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.id").value(group.getId()))
                    .andExpect(jsonPath("$.data.groupName").value("IELTS Writing"))
                    .andExpect(jsonPath("$.data.postCount").value(1));
        }

        @Test
        @DisplayName("Get group by ID: Fail - non-positive groupId returns 400 INVALID_REQUEST")
        void testGetGroupById_Fail_InvalidId() throws Exception {
            mockMvc.perform(get(BASE_URL + "/{groupId}", 0L)
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors[0].code").value("INVALID_REQUEST"));
        }

        @Test
        @DisplayName("Get group by ID: Fail - not found returns 404 POST_GROUP_NOT_FOUND")
        void testGetGroupById_Fail_NotFound() throws Exception {
            mockMvc.perform(get(BASE_URL + "/{groupId}", 999999L)
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.errors[0].code").value("POST_GROUP_NOT_FOUND"));
        }
    }

    // ─────────────────────── createGroup ───────────────────────

    @Nested
    @DisplayName("createGroup")
    class CreateGroupTests {

        @Test
        @DisplayName("Create group: Success - trims fields, returns 201, and records POST_GROUP_CREATE audit")
        void testCreateGroup_Success() throws Exception {
            AdminPostGroupRequest request = new AdminPostGroupRequest("  Vocabulary Hub  ", "  Word lists  ");

            String json = mockMvc.perform(post(BASE_URL)
                            .header("Authorization", "Bearer " + adminToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(request)))
                    .andExpect(status().isCreated())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.groupName").value("Vocabulary Hub"))
                    .andExpect(jsonPath("$.data.description").value("Word lists"))
                    .andExpect(jsonPath("$.data.postCount").value(0))
                    .andReturn()
                    .getResponse()
                    .getContentAsString();

            Long createdId = objectMapper.readTree(json).path("data").path("id").asLong();

            entityManager.flush();
            entityManager.clear();

            PostGroup saved = postGroupRepository.findById(createdId).orElseThrow();
            assertThat(saved.getGroupName()).isEqualTo("Vocabulary Hub");
            assertThat(saved.getDescription()).isEqualTo("Word lists");

            List<AdminAuditLog> audits = findGroupAudits(createdId);
            assertThat(audits).hasSize(1);
            assertThat(audits.getFirst().getAction()).isEqualTo(AdminAuditAction.POST_GROUP_CREATE);
            assertThat(audits.getFirst().getAdminId()).isEqualTo(adminUser.getId());
        }

        @Test
        @DisplayName("Create group: Fail - duplicate name case-insensitively returns 409 POST_GROUP_ALREADY_EXISTS")
        void testCreateGroup_Fail_DuplicateName() throws Exception {
            persistGroup("English Grammar", "Existing");

            AdminPostGroupRequest request = new AdminPostGroupRequest("english grammar", "Duplicate");

            mockMvc.perform(post(BASE_URL)
                            .header("Authorization", "Bearer " + adminToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(request)))
                    .andExpect(status().isConflict())
                    .andExpect(jsonPath("$.errors[0].code").value("POST_GROUP_ALREADY_EXISTS"));

            assertThat(adminAuditRepository.findAll()).isEmpty();
        }

        @Test
        @DisplayName("Create group: Fail - blank groupName returns 400 INVALID_REQUEST")
        void testCreateGroup_Fail_BlankName() throws Exception {
            AdminPostGroupRequest request = new AdminPostGroupRequest("  ", "Desc");

            mockMvc.perform(post(BASE_URL)
                            .header("Authorization", "Bearer " + adminToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(request)))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors[0].code").value("INVALID_REQUEST"));
        }

        @Test
        @DisplayName("Create group: Fail - regular USER role returns 403 UNAUTHORIZED")
        void testCreateGroup_Fail_ForbiddenForRegularUser() throws Exception {
            AdminPostGroupRequest request = new AdminPostGroupRequest("Unauthorized", "Desc");

            mockMvc.perform(post(BASE_URL)
                            .header("Authorization", "Bearer " + userToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(request)))
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.errors[0].code").value("UNAUTHORIZED"));
        }
    }

    // ─────────────────────── updateGroup ───────────────────────

    @Nested
    @DisplayName("updateGroup")
    class UpdateGroupTests {

        @Test
        @DisplayName("Update group: Success - overwrites name and clears null description, records audit")
        void testUpdateGroup_Success() throws Exception {
            PostGroup group = persistGroup("Old Group", "Old description");
            AdminPostGroupRequest request = new AdminPostGroupRequest("  New Group  ", null);

            mockMvc.perform(put(BASE_URL + "/{groupId}", group.getId())
                            .header("Authorization", "Bearer " + adminToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(request)))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.groupName").value("New Group"))
                    .andExpect(jsonPath("$.data.description").doesNotExist());

            entityManager.flush();
            entityManager.clear();

            PostGroup updated = postGroupRepository.findById(group.getId()).orElseThrow();
            assertThat(updated.getGroupName()).isEqualTo("New Group");
            assertThat(updated.getDescription()).isNull();

            List<AdminAuditLog> audits = findGroupAudits(group.getId());
            assertThat(audits).hasSize(1);
            assertThat(audits.getFirst().getAction()).isEqualTo(AdminAuditAction.POST_GROUP_UPDATE);
        }

        @Test
        @DisplayName("Update group: Fail - duplicate name belonging to another group returns 409 POST_GROUP_ALREADY_EXISTS")
        void testUpdateGroup_Fail_DuplicateName() throws Exception {
            persistGroup("Existing Group", "Desc");
            PostGroup target = persistGroup("Target Group", "Desc");

            mockMvc.perform(put(BASE_URL + "/{groupId}", target.getId())
                            .header("Authorization", "Bearer " + adminToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(new AdminPostGroupRequest("existing group", null))))
                    .andExpect(status().isConflict())
                    .andExpect(jsonPath("$.errors[0].code").value("POST_GROUP_ALREADY_EXISTS"));
        }
    }

    // ─────────────────────── deleteGroup ───────────────────────

    @Nested
    @DisplayName("deleteGroup")
    class DeleteGroupTests {

        @Test
        @DisplayName("Delete group: Success - deletes empty group and records POST_GROUP_DELETE audit")
        void testDeleteGroup_Success() throws Exception {
            PostGroup group = persistGroup("Empty Group", "To delete");

            entityManager.flush();
            entityManager.clear();

            mockMvc.perform(delete(BASE_URL + "/{groupId}", group.getId())
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true));

            entityManager.flush();
            entityManager.clear();

            assertThat(postGroupRepository.findById(group.getId())).isEmpty();
            List<AdminAuditLog> audits = findGroupAudits(group.getId());
            assertThat(audits).hasSize(1);
            assertThat(audits.getFirst().getAction()).isEqualTo(AdminAuditAction.POST_GROUP_DELETE);
        }

        @Test
        @DisplayName("Delete group: Fail - group with posts returns 409 POST_GROUP_IN_USE")
        void testDeleteGroup_Fail_InUse() throws Exception {
            PostGroup group = persistGroup("Busy Group", "Has posts");
            persistPost(group, "Blocking post");

            entityManager.flush();
            entityManager.clear();

            mockMvc.perform(delete(BASE_URL + "/{groupId}", group.getId())
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isConflict())
                    .andExpect(jsonPath("$.errors[0].code").value("POST_GROUP_IN_USE"));

            assertThat(postGroupRepository.findById(group.getId())).isPresent();
            assertThat(findGroupAudits(group.getId())).isEmpty();
        }

        @Test
        @DisplayName("Delete group: Fail - not found returns 404 POST_GROUP_NOT_FOUND")
        void testDeleteGroup_Fail_NotFound() throws Exception {
            mockMvc.perform(delete(BASE_URL + "/{groupId}", 999999L)
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.errors[0].code").value("POST_GROUP_NOT_FOUND"));
        }
    }
}
