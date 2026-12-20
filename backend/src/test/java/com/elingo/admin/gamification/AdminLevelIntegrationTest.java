package com.elingo.admin.gamification;

import com.elingo.BaseIntegrationTest;
import com.elingo.admin.audit.entity.AdminAuditAction;
import com.elingo.admin.audit.entity.AdminAuditLog;
import com.elingo.admin.audit.entity.AdminAuditTargetType;
import com.elingo.admin.audit.repository.AdminAuditRepository;
import com.elingo.auth.service.JwtService;
import com.elingo.gamification.catalog.LevelCatalog;
import com.elingo.gamification.dto.request.LevelRequest;
import com.elingo.gamification.entity.Level;
import com.elingo.gamification.entity.UserXp;
import com.elingo.gamification.repository.LevelRepository;
import com.elingo.gamification.repository.UserXpRepository;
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
import org.springframework.test.context.transaction.AfterTransaction;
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

public class AdminLevelIntegrationTest extends BaseIntegrationTest {

    private static final String BASE_URL = "/admin/gamification/levels";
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
    private LevelCatalog levelCatalog;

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
        levelCatalog.reload();

        adminUser = persistUser("admin_level_mgr", "admin_level_mgr@elingo.test", Role.ADMIN);
        adminToken = jwtService.generateAccessToken(adminUser.getId().toString(), adminUser.getRole().name());

        regularUser = persistUser("user_level_viewer", "user_level_viewer@elingo.test", Role.USER);
        userToken = jwtService.generateAccessToken(regularUser.getId().toString(), regularUser.getRole().name());
    }

    @AfterTransaction
    void reloadCatalogAfterRollback() {
        levelCatalog.reload();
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

    private Level persistLevel(int levelNo, int requiredXp, String title) {
        return levelRepository.save(Level.builder()
                .levelNo((short) levelNo)
                .requiredXp(requiredXp)
                .title(title)
                .build());
    }

    private List<AdminAuditLog> findLevelAudits(int levelNo) {
        return adminAuditRepository.findAll().stream()
                .filter(log -> log.getTargetType() == AdminAuditTargetType.LEVEL
                        && String.valueOf(levelNo).equals(log.getTargetId()))
                .toList();
    }

    // ─────────────────────── getAllLevels ───────────────────────

    @Nested
    @DisplayName("getAllLevels")
    class GetAllLevelsTests {

        @Test
        @DisplayName("Get all levels: Success - returns levels ordered by levelNo ascending")
        void testGetAllLevels_Success() throws Exception {
            persistLevel(2, 100, "Explorer");
            persistLevel(1, 0, "Beginner");

            mockMvc.perform(get(BASE_URL)
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data", hasSize(2)))
                    .andExpect(jsonPath("$.data[0].levelNo").value(1))
                    .andExpect(jsonPath("$.data[1].levelNo").value(2));
        }

        @Test
        @DisplayName("Get all levels: Fail - security checks return 403/401")
        void testGetAllLevels_Fail_Security() throws Exception {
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

    // ─────────────────────── getLevelByNo ───────────────────────

    @Nested
    @DisplayName("getLevelByNo")
    class GetLevelByNoTests {

        @Test
        @DisplayName("Get level by number: Success - returns level details")
        void testGetLevelByNo_Success() throws Exception {
            persistLevel(1, 0, "Beginner");
            persistLevel(2, 100, "Explorer");

            mockMvc.perform(get(BASE_URL + "/{levelNo}", 2)
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.levelNo").value(2))
                    .andExpect(jsonPath("$.data.requiredXp").value(100))
                    .andExpect(jsonPath("$.data.title").value("Explorer"));
        }

        @Test
        @DisplayName("Get level by number: Fail - not found returns 404 LEVEL_NOT_FOUND")
        void testGetLevelByNo_Fail_NotFound() throws Exception {
            mockMvc.perform(get(BASE_URL + "/{levelNo}", 99)
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.errors[0].code").value("LEVEL_NOT_FOUND"));
        }
    }

    // ─────────────────────── createLevel ───────────────────────

    @Nested
    @DisplayName("createLevel")
    class CreateLevelTests {

        @Test
        @DisplayName("Create level: Success - auto-assigns next levelNo, reloads LevelCatalog, and records audit log")
        void testCreateLevel_Success() throws Exception {
            persistLevel(1, 0, "Beginner");
            persistLevel(2, 100, "Explorer");

            LevelRequest request = new LevelRequest(300, "  Master  ");

            mockMvc.perform(post(BASE_URL)
                            .header("Authorization", "Bearer " + adminToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(request)))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.levelNo").value(3))
                    .andExpect(jsonPath("$.data.requiredXp").value(300))
                    .andExpect(jsonPath("$.data.title").value("Master"));

            entityManager.flush();
            entityManager.clear();

            Level created = levelRepository.findById((short) 3).orElseThrow();
            assertThat(created.getRequiredXp()).isEqualTo(300);
            assertThat(created.getTitle()).isEqualTo("Master");
            assertThat(levelCatalog.getByLevelNo(3)).isNotNull();

            List<AdminAuditLog> audits = findLevelAudits(3);
            assertThat(audits).hasSize(1);
            assertThat(audits.getFirst().getAction()).isEqualTo(AdminAuditAction.LEVEL_CREATE);
            assertThat(audits.getFirst().getAdminId()).isEqualTo(adminUser.getId());
        }

        @Test
        @DisplayName("Create level: Fail - requiredXp <= previous level returns 400 LEVEL_REQUIRED_XP_INVALID")
        void testCreateLevel_Fail_ProgressionViolation() throws Exception {
            persistLevel(1, 0, "Beginner");
            persistLevel(2, 100, "Explorer");

            LevelRequest request = new LevelRequest(100, "Invalid");

            mockMvc.perform(post(BASE_URL)
                            .header("Authorization", "Bearer " + adminToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(request)))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors[0].code").value("LEVEL_REQUIRED_XP_INVALID"));

            assertThat(adminAuditRepository.findAll()).isEmpty();
        }

        @Test
        @DisplayName("Create level: Fail - regular USER role returns 403 UNAUTHORIZED")
        void testCreateLevel_Fail_ForbiddenForRegularUser() throws Exception {
            LevelRequest request = new LevelRequest(150, "Unauthorized");

            mockMvc.perform(post(BASE_URL)
                            .header("Authorization", "Bearer " + userToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(request)))
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.errors[0].code").value("UNAUTHORIZED"));
        }
    }

    // ─────────────────────── updateLevel ───────────────────────

    @Nested
    @DisplayName("updateLevel")
    class UpdateLevelTests {

        @Test
        @DisplayName("Update level: Success - updates XP within progression bounds, reloads catalog, and records audit")
        void testUpdateLevel_Success() throws Exception {
            persistLevel(1, 0, "Beginner");
            persistLevel(2, 100, "Explorer");
            persistLevel(3, 300, "Master");

            LevelRequest request = new LevelRequest(150, "Intermediate Explorer");

            mockMvc.perform(put(BASE_URL + "/{levelNo}", 2)
                            .header("Authorization", "Bearer " + adminToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(request)))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.levelNo").value(2))
                    .andExpect(jsonPath("$.data.requiredXp").value(150))
                    .andExpect(jsonPath("$.data.title").value("Intermediate Explorer"));

            entityManager.flush();
            entityManager.clear();

            Level updated = levelRepository.findById((short) 2).orElseThrow();
            assertThat(updated.getRequiredXp()).isEqualTo(150);
            assertThat(levelCatalog.getByLevelNo(2).getRequiredXp()).isEqualTo(150);

            List<AdminAuditLog> audits = findLevelAudits(2);
            assertThat(audits).hasSize(1);
            assertThat(audits.getFirst().getAction()).isEqualTo(AdminAuditAction.LEVEL_UPDATE);
        }

        @Test
        @DisplayName("Update level: Fail - modifying level 1 returns 400 DEFAULT_LEVEL_CANNOT_BE_MODIFIED")
        void testUpdateLevel_Fail_DefaultLevel1() throws Exception {
            persistLevel(1, 0, "Beginner");

            mockMvc.perform(put(BASE_URL + "/{levelNo}", 1)
                            .header("Authorization", "Bearer " + adminToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(new LevelRequest(50, "Hacked"))))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors[0].code").value("DEFAULT_LEVEL_CANNOT_BE_MODIFIED"));

            assertThat(findLevelAudits(1)).isEmpty();
        }

        @Test
        @DisplayName("Update level: Fail - XP violating next level returns 400 LEVEL_REQUIRED_XP_INVALID")
        void testUpdateLevel_Fail_ProgressionViolation() throws Exception {
            persistLevel(1, 0, "Beginner");
            persistLevel(2, 100, "Explorer");
            persistLevel(3, 300, "Master");

            mockMvc.perform(put(BASE_URL + "/{levelNo}", 2)
                            .header("Authorization", "Bearer " + adminToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(new LevelRequest(350, "Too High"))))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors[0].code").value("LEVEL_REQUIRED_XP_INVALID"));
        }
    }

    // ─────────────────────── deleteLevel ───────────────────────

    @Nested
    @DisplayName("deleteLevel")
    class DeleteLevelTests {

        @Test
        @DisplayName("Delete level: Success - deletes highest unused level, reloads catalog, and records audit")
        void testDeleteLevel_Success() throws Exception {
            persistLevel(1, 0, "Beginner");
            persistLevel(2, 100, "Explorer");
            persistLevel(3, 300, "Master");
            levelCatalog.reload();

            mockMvc.perform(delete(BASE_URL + "/{levelNo}", 3)
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true));

            entityManager.flush();
            entityManager.clear();

            assertThat(levelRepository.findById((short) 3)).isEmpty();
            assertThat(levelCatalog.getByLevelNo(3)).isNull();

            List<AdminAuditLog> audits = findLevelAudits(3);
            assertThat(audits).hasSize(1);
            assertThat(audits.getFirst().getAction()).isEqualTo(AdminAuditAction.LEVEL_DELETE);
        }

        @Test
        @DisplayName("Delete level: Fail - level 1 returns 400 DEFAULT_LEVEL_CANNOT_BE_MODIFIED")
        void testDeleteLevel_Fail_DefaultLevel1() throws Exception {
            persistLevel(1, 0, "Beginner");

            mockMvc.perform(delete(BASE_URL + "/{levelNo}", 1)
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors[0].code").value("DEFAULT_LEVEL_CANNOT_BE_MODIFIED"));
        }

        @Test
        @DisplayName("Delete level: Fail - non-highest level returns 400 LEVEL_NOT_HIGHEST")
        void testDeleteLevel_Fail_NotHighest() throws Exception {
            persistLevel(1, 0, "Beginner");
            persistLevel(2, 100, "Explorer");
            persistLevel(3, 300, "Master");

            mockMvc.perform(delete(BASE_URL + "/{levelNo}", 2)
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors[0].code").value("LEVEL_NOT_HIGHEST"));

            assertThat(levelRepository.findById((short) 2)).isPresent();
        }

        @Test
        @DisplayName("Delete level: Fail - level with active users returns 400 LEVEL_HAS_ACTIVE_USERS")
        void testDeleteLevel_Fail_HasActiveUsers() throws Exception {
            persistLevel(1, 0, "Beginner");
            Level level2 = persistLevel(2, 100, "Explorer");
            userXpRepository.save(UserXp.builder()
                    .user(regularUser)
                    .totalXp(120)
                    .level(level2)
                    .build());

            mockMvc.perform(delete(BASE_URL + "/{levelNo}", 2)
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors[0].code").value("LEVEL_HAS_ACTIVE_USERS"));

            assertThat(levelRepository.findById((short) 2)).isPresent();
        }

        @Test
        @DisplayName("Delete level: Fail - regular USER role returns 403 UNAUTHORIZED")
        void testDeleteLevel_Fail_ForbiddenForRegularUser() throws Exception {
            persistLevel(1, 0, "Beginner");
            persistLevel(2, 100, "Explorer");

            mockMvc.perform(delete(BASE_URL + "/{levelNo}", 2)
                            .header("Authorization", "Bearer " + userToken))
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.errors[0].code").value("UNAUTHORIZED"));

            assertThat(levelRepository.findById((short) 2)).isPresent();
        }
    }
}
