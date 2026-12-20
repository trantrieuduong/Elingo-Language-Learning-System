package com.elingo.admin.systemconfig;

import com.elingo.BaseIntegrationTest;
import com.elingo.admin.audit.entity.AdminAuditAction;
import com.elingo.admin.audit.entity.AdminAuditLog;
import com.elingo.admin.audit.entity.AdminAuditTargetType;
import com.elingo.admin.audit.repository.AdminAuditRepository;
import com.elingo.admin.systemconfig.dto.request.UpdateSystemConfigRequest;
import com.elingo.auth.service.JwtService;
import com.elingo.common.entity.ConfigModule;
import com.elingo.common.entity.SystemConfig;
import com.elingo.common.enums.SystemConfigKey;
import com.elingo.common.repository.SystemConfigRepository;
import com.elingo.common.service.SystemConfigService;
import com.elingo.common.util.AesGcmUtil;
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
import org.springframework.test.web.servlet.ResultActions;
import tools.jackson.databind.ObjectMapper;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.containsInAnyOrder;
import static org.hamcrest.Matchers.everyItem;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

public class AdminSystemConfigIntegrationTest extends BaseIntegrationTest {

    private static final String BASE_URL = "/admin/system-configs";
    private static final String MODULES_URL = BASE_URL + "/config-module";
    private static final String DEFAULT_PASSWORD = "Password123@";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private SystemConfigRepository systemConfigRepository;

    @Autowired
    private SystemConfigService systemConfigService;

    @Autowired
    private AdminAuditRepository adminAuditRepository;

    @Autowired
    private AesGcmUtil aesGcmUtil;

    @Autowired
    private JwtService jwtService;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private EntityManager entityManager;

    private User adminUser;
    private String adminToken;
    private String userToken;

    @BeforeEach
    void setUp() {
        systemConfigService.reload();

        adminUser = persistUser("admin_sysconfig", "admin_sysconfig@elingo.test", Role.ADMIN);
        adminToken = jwtService.generateAccessToken(adminUser.getId().toString(), adminUser.getRole().name());

        User regularUser = persistUser("user_sysconfig", "user_sysconfig@elingo.test", Role.USER);
        userToken = jwtService.generateAccessToken(regularUser.getId().toString(), regularUser.getRole().name());
    }

    @AfterTransaction
    void reloadCacheAfterRollback() {
        // Restore in-memory cache from clean DB state after @Transactional rollback
        systemConfigService.reload();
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

    private ResultActions performGetConfigs(ConfigModule module, String token) throws Exception {
        var request = get(BASE_URL);
        if (module != null) {
            request.param("module", module.name());
        }
        if (token != null) {
            request.header("Authorization", "Bearer " + token);
        }
        return mockMvc.perform(request);
    }

    private ResultActions performUpdateConfig(String key, Object body, String token) throws Exception {
        var request = put(BASE_URL + "/{key}", key)
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(body));
        if (token != null) {
            request.header("Authorization", "Bearer " + token);
        }
        return mockMvc.perform(request);
    }

    private List<AdminAuditLog> findSystemConfigAuditLogs(String configKey) {
        return adminAuditRepository.findAll().stream()
                .filter(log -> log.getTargetType() == AdminAuditTargetType.SYSTEM_CONFIG
                        && configKey.equals(log.getDetail()))
                .toList();
    }

    // ─────────────────────── getConfigs ───────────────────────

    @Nested
    @DisplayName("getConfigs")
    class GetConfigsTests {

        @Test
        @DisplayName("Get configs: Success - returns all seeded configs and masks non-blank secret values")
        void testGetConfigs_Success_AllSeededWithSecretMasked() throws Exception {
            SystemConfig secretConfig = systemConfigRepository
                    .findByConfigKey(SystemConfigKey.SEPAY_SECRET_KEY.getKey())
                    .orElseThrow();
            secretConfig.setConfigValue(aesGcmUtil.encrypt("raw-secret-value", secretConfig.getConfigKey()));
            systemConfigRepository.saveAndFlush(secretConfig);

            performGetConfigs(null, adminToken)
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data", hasSize(SystemConfigKey.values().length)))
                    .andExpect(jsonPath("$.data[?(@.configKey=='" + SystemConfigKey.SEPAY_SECRET_KEY.getKey() + "')].configValue")
                            .value(contains("********")))
                    .andExpect(jsonPath("$.data[?(@.configKey=='" + SystemConfigKey.MODERATION_OPENAI_API_KEY.getKey() + "')].configValue")
                            .value(contains("")))
                    .andExpect(jsonPath("$.data[?(@.configKey=='" + SystemConfigKey.REFUND_MAX_DAYS.getKey() + "')].configValue")
                            .value(contains("3")));
        }

        @Test
        @DisplayName("Get configs: Success - filters configs by module")
        void testGetConfigs_Success_FilterByModule() throws Exception {
            long expectedPremiumCount = java.util.Arrays.stream(SystemConfigKey.values())
                    .filter(k -> k.getModule() == ConfigModule.PREMIUM)
                    .count();

            performGetConfigs(ConfigModule.PREMIUM, adminToken)
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data", hasSize((int) expectedPremiumCount)))
                    .andExpect(jsonPath("$.data[*].module", everyItem(is("PREMIUM"))));
        }

        @Test
        @DisplayName("Get configs: Fail - invalid module query parameter returns 400 PARAM_TYPE_MISMATCH")
        void testGetConfigs_Fail_InvalidModuleParam() throws Exception {
            mockMvc.perform(get(BASE_URL)
                            .param("module", "NON_EXISTENT_MODULE")
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].field").value("module"))
                    .andExpect(jsonPath("$.errors[0].code").value("PARAM_TYPE_MISMATCH"));
        }

        @Test
        @DisplayName("Get configs: Fail - unauthenticated request returns 403")
        void testGetConfigs_Fail_Unauthenticated() throws Exception {
            performGetConfigs(null, null)
                    .andExpect(status().isForbidden());
        }

        @Test
        @DisplayName("Get configs: Fail - invalid JWT token returns 401 UNAUTHENTICATED")
        void testGetConfigs_Fail_InvalidToken() throws Exception {
            performGetConfigs(null, "invalid.jwt.token")
                    .andExpect(status().isUnauthorized())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("UNAUTHENTICATED"));
        }

        @Test
        @DisplayName("Get configs: Fail - regular USER role returns 403 UNAUTHORIZED")
        void testGetConfigs_Fail_ForbiddenForRegularUser() throws Exception {
            performGetConfigs(null, userToken)
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("UNAUTHORIZED"));
        }
    }

    // ─────────────────────── getConfigModules ───────────────────────

    @Nested
    @DisplayName("getConfigModules")
    class GetConfigModulesTests {

        @Test
        @DisplayName("Get config modules: Success - returns all ConfigModule enum names")
        void testGetConfigModules_Success() throws Exception {
            mockMvc.perform(get(MODULES_URL)
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data", hasSize(ConfigModule.values().length)))
                    .andExpect(jsonPath("$.data", containsInAnyOrder("PREMIUM", "COMMUNITY", "GAMIFICATION")));
        }

        @Test
        @DisplayName("Get config modules: Fail - unauthenticated request returns 403")
        void testGetConfigModules_Fail_Unauthenticated() throws Exception {
            mockMvc.perform(get(MODULES_URL))
                    .andExpect(status().isForbidden());
        }

        @Test
        @DisplayName("Get config modules: Fail - regular USER role returns 403 UNAUTHORIZED")
        void testGetConfigModules_Fail_ForbiddenForRegularUser() throws Exception {
            mockMvc.perform(get(MODULES_URL)
                            .header("Authorization", "Bearer " + userToken))
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("UNAUTHORIZED"));
        }
    }

    // ─────────────────────── updateConfig ───────────────────────

    @Nested
    @DisplayName("updateConfig")
    class UpdateConfigTests {

        @Test
        @DisplayName("Update config: Success - updates non-secret STRING config, reloads cache, and records audit log")
        void testUpdateConfig_Success_NonSecretString() throws Exception {
            String key = SystemConfigKey.BANK_CODE_PREFIX.getKey();
            UpdateSystemConfigRequest request = new UpdateSystemConfigRequest("  ELGO_PRO  ", "Updated bank code prefix");

            performUpdateConfig(key, request, adminToken)
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.configKey").value(key))
                    .andExpect(jsonPath("$.data.configValue").value("ELGO_PRO"))
                    .andExpect(jsonPath("$.data.valueType").value("STRING"))
                    .andExpect(jsonPath("$.data.isSecret").value(false))
                    .andExpect(jsonPath("$.data.module").value("PREMIUM"))
                    .andExpect(jsonPath("$.data.description").value("Updated bank code prefix"))
                    .andExpect(jsonPath("$.data.updatedBy").value(adminUser.getId()));

            entityManager.flush();
            entityManager.clear();

            SystemConfig saved = systemConfigRepository.findByConfigKey(key).orElseThrow();
            assertThat(saved.getConfigValue()).isEqualTo("ELGO_PRO");
            assertThat(saved.getDescription()).isEqualTo("Updated bank code prefix");
            assertThat(saved.getUpdatedBy()).isEqualTo(adminUser.getId());

            assertThat(systemConfigService.getString(SystemConfigKey.BANK_CODE_PREFIX)).isEqualTo("ELGO_PRO");

            List<AdminAuditLog> auditLogs = findSystemConfigAuditLogs(key);
            assertThat(auditLogs).hasSize(1);
            AdminAuditLog audit = auditLogs.getFirst();
            assertThat(audit.getAdminId()).isEqualTo(adminUser.getId());
            assertThat(audit.getAction()).isEqualTo(AdminAuditAction.SYSTEM_CONFIG_UPDATE);
            assertThat(audit.getTargetType()).isEqualTo(AdminAuditTargetType.SYSTEM_CONFIG);
            assertThat(audit.getDetail()).isEqualTo(key);
        }

        @Test
        @DisplayName("Update config: Success - updates INT config and reloads typed cache value")
        void testUpdateConfig_Success_IntConfig() throws Exception {
            String key = SystemConfigKey.REFUND_MAX_DAYS.getKey();
            UpdateSystemConfigRequest request = new UpdateSystemConfigRequest("7", "Extended refund window");

            performUpdateConfig(key, request, adminToken)
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.configKey").value(key))
                    .andExpect(jsonPath("$.data.configValue").value("7"))
                    .andExpect(jsonPath("$.data.valueType").value("INT"));

            entityManager.flush();
            entityManager.clear();

            SystemConfig saved = systemConfigRepository.findByConfigKey(key).orElseThrow();
            assertThat(saved.getConfigValue()).isEqualTo("7");
            assertThat(systemConfigService.getInt(SystemConfigKey.REFUND_MAX_DAYS)).isEqualTo(7);
            assertThat(findSystemConfigAuditLogs(key)).hasSize(1);
        }

        @Test
        @DisplayName("Update config: Success - encrypts secret config in DB, masks response, and decrypts in cache")
        void testUpdateConfig_Success_SecretEncrypted() throws Exception {
            String key = SystemConfigKey.SEPAY_SECRET_KEY.getKey();
            String rawSecret = "sepay-live-secret-key-999";
            UpdateSystemConfigRequest request = new UpdateSystemConfigRequest("  " + rawSecret + "  ", "SePay webhook key");

            performUpdateConfig(key, request, adminToken)
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.configKey").value(key))
                    .andExpect(jsonPath("$.data.configValue").value("********"))
                    .andExpect(jsonPath("$.data.isSecret").value(true))
                    .andExpect(jsonPath("$.data.description").value("SePay webhook key"))
                    .andExpect(jsonPath("$.data.updatedBy").value(adminUser.getId()));

            entityManager.flush();
            entityManager.clear();

            SystemConfig saved = systemConfigRepository.findByConfigKey(key).orElseThrow();
            assertThat(saved.getConfigValue()).startsWith("v1:");
            assertThat(saved.getConfigValue()).isNotEqualTo(rawSecret);
            assertThat(aesGcmUtil.decrypt(saved.getConfigValue(), key)).isEqualTo(rawSecret);
            assertThat(systemConfigService.getString(SystemConfigKey.SEPAY_SECRET_KEY)).isEqualTo(rawSecret);

            List<AdminAuditLog> auditLogs = findSystemConfigAuditLogs(key);
            assertThat(auditLogs).hasSize(1);
            assertThat(auditLogs.getFirst().getDetail()).isEqualTo(key);
        }

        @Test
        @DisplayName("Update config: Success - keeps existing secret ciphertext when masked placeholder '********' is sent")
        void testUpdateConfig_Success_KeepExistingSecretWhenMaskedSent() throws Exception {
            String key = SystemConfigKey.SEPAY_SECRET_KEY.getKey();
            String originalCiphertext = aesGcmUtil.encrypt("existing-secret-abc", key);
            SystemConfig existing = systemConfigRepository.findByConfigKey(key).orElseThrow();
            existing.setConfigValue(originalCiphertext);
            systemConfigRepository.saveAndFlush(existing);

            UpdateSystemConfigRequest request = new UpdateSystemConfigRequest("********", "Updated description only");

            performUpdateConfig(key, request, adminToken)
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.configValue").value("********"))
                    .andExpect(jsonPath("$.data.description").value("Updated description only"));

            entityManager.flush();
            entityManager.clear();

            SystemConfig saved = systemConfigRepository.findByConfigKey(key).orElseThrow();
            assertThat(saved.getConfigValue()).isEqualTo(originalCiphertext);
            assertThat(saved.getDescription()).isEqualTo("Updated description only");
            assertThat(systemConfigService.getString(SystemConfigKey.SEPAY_SECRET_KEY)).isEqualTo("existing-secret-abc");
        }

        @Test
        @DisplayName("Update config: Success - clears secret value when blank value is submitted")
        void testUpdateConfig_Success_ClearsSecretWhenBlank() throws Exception {
            String key = SystemConfigKey.SEPAY_SECRET_KEY.getKey();
            SystemConfig existing = systemConfigRepository.findByConfigKey(key).orElseThrow();
            existing.setConfigValue(aesGcmUtil.encrypt("old-secret", key));
            systemConfigRepository.saveAndFlush(existing);

            UpdateSystemConfigRequest request = new UpdateSystemConfigRequest("   ", "Cleared secret");

            performUpdateConfig(key, request, adminToken)
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.configValue").value(""));

            entityManager.flush();
            entityManager.clear();

            SystemConfig saved = systemConfigRepository.findByConfigKey(key).orElseThrow();
            assertThat(saved.getConfigValue()).isEmpty();
            assertThat(systemConfigService.getString(SystemConfigKey.SEPAY_SECRET_KEY)).isEmpty();
        }

        @Test
        @DisplayName("Update config: Fail - null value returns 400 INVALID_REQUEST without audit log")
        void testUpdateConfig_Fail_NullValue() throws Exception {
            String key = SystemConfigKey.BANK_CODE_PREFIX.getKey();
            String jsonBody = "{\"value\": null, \"description\": \"Invalid null\"}";

            mockMvc.perform(put(BASE_URL + "/{key}", key)
                            .header("Authorization", "Bearer " + adminToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(jsonBody))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].field").value("value"))
                    .andExpect(jsonPath("$.errors[0].code").value("INVALID_REQUEST"));

            assertThat(findSystemConfigAuditLogs(key)).isEmpty();
        }

        @Test
        @DisplayName("Update config: Fail - malformed JSON returns 400 MALFORMED_JSON")
        void testUpdateConfig_Fail_MalformedJson() throws Exception {
            String key = SystemConfigKey.BANK_CODE_PREFIX.getKey();

            mockMvc.perform(put(BASE_URL + "/{key}", key)
                            .header("Authorization", "Bearer " + adminToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{invalid-json"))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("MALFORMED_JSON"));
        }

        @Test
        @DisplayName("Update config: Fail - invalid value type for INT config returns 400 SYSTEM_CONFIG_VALUE_INVALID")
        void testUpdateConfig_Fail_InvalidIntValue() throws Exception {
            String key = SystemConfigKey.REFUND_MAX_DAYS.getKey();
            UpdateSystemConfigRequest request = new UpdateSystemConfigRequest("not-an-integer", "Invalid int");

            performUpdateConfig(key, request, adminToken)
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("SYSTEM_CONFIG_VALUE_INVALID"));

            entityManager.flush();
            entityManager.clear();

            SystemConfig unchanged = systemConfigRepository.findByConfigKey(key).orElseThrow();
            assertThat(unchanged.getConfigValue()).isEqualTo("3");
            assertThat(findSystemConfigAuditLogs(key)).isEmpty();
        }

        @Test
        @DisplayName("Update config: Fail - unknown config key returns 404 SYSTEM_CONFIG_NOT_FOUND")
        void testUpdateConfig_Fail_NotFound() throws Exception {
            String unknownKey = "app.unknown.nonexistent.key";
            UpdateSystemConfigRequest request = new UpdateSystemConfigRequest("some-value", "desc");

            performUpdateConfig(unknownKey, request, adminToken)
                    .andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("SYSTEM_CONFIG_NOT_FOUND"));

            assertThat(findSystemConfigAuditLogs(unknownKey)).isEmpty();
        }

        @Test
        @DisplayName("Update config: Fail - unauthenticated request returns 403")
        void testUpdateConfig_Fail_Unauthenticated() throws Exception {
            String key = SystemConfigKey.BANK_CODE_PREFIX.getKey();
            performUpdateConfig(key, new UpdateSystemConfigRequest("ELGO", "desc"), null)
                    .andExpect(status().isForbidden());
        }

        @Test
        @DisplayName("Update config: Fail - invalid JWT token returns 401 UNAUTHENTICATED")
        void testUpdateConfig_Fail_InvalidToken() throws Exception {
            String key = SystemConfigKey.BANK_CODE_PREFIX.getKey();
            performUpdateConfig(key, new UpdateSystemConfigRequest("ELGO", "desc"), "invalid.jwt.token")
                    .andExpect(status().isUnauthorized())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("UNAUTHENTICATED"));
        }

        @Test
        @DisplayName("Update config: Fail - regular USER role returns 403 UNAUTHORIZED without modifying DB")
        void testUpdateConfig_Fail_ForbiddenForRegularUser() throws Exception {
            String key = SystemConfigKey.REFUND_MAX_DAYS.getKey();
            performUpdateConfig(key, new UpdateSystemConfigRequest("99", "Hack attempt"), userToken)
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("UNAUTHORIZED"));

            SystemConfig unchanged = systemConfigRepository.findByConfigKey(key).orElseThrow();
            assertThat(unchanged.getConfigValue()).isEqualTo("3");
            assertThat(findSystemConfigAuditLogs(key)).isEmpty();
        }
    }
}
