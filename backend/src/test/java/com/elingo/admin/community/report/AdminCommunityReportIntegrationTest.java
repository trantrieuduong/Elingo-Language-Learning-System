package com.elingo.admin.community.report;

import com.elingo.BaseIntegrationTest;
import com.elingo.admin.audit.entity.AdminAuditAction;
import com.elingo.admin.audit.entity.AdminAuditLog;
import com.elingo.admin.audit.entity.AdminAuditTargetType;
import com.elingo.admin.audit.repository.AdminAuditRepository;
import com.elingo.admin.community.report.dto.request.RejectReportRequest;
import com.elingo.admin.community.report.dto.request.ResolveReportRequest;
import com.elingo.auth.service.JwtService;
import com.elingo.common.event.NotificationEvent;
import com.elingo.report.entity.Report;
import com.elingo.report.entity.ReportImage;
import com.elingo.report.entity.ReportStatus;
import com.elingo.report.entity.ReportTargetType;
import com.elingo.report.repository.ReportImageRepository;
import com.elingo.report.repository.ReportRepository;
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
import org.springframework.test.web.servlet.MockMvc;
import tools.jackson.databind.ObjectMapper;

import java.time.LocalDate;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@RecordApplicationEvents
public class AdminCommunityReportIntegrationTest extends BaseIntegrationTest {

    private static final String BASE_URL = "/admin/community/reports";
    private static final String DEFAULT_PASSWORD = "Password123@";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ReportRepository reportRepository;

    @Autowired
    private ReportImageRepository reportImageRepository;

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
    private User reporterUser;
    private String userToken;

    @BeforeEach
    void setUp() {
        adminUser = persistUser("admin_rep_mgr", "admin_rep_mgr@elingo.test", Role.ADMIN);
        adminToken = jwtService.generateAccessToken(adminUser.getId().toString(), adminUser.getRole().name());

        reporterUser = persistUser("reporter_user", "reporter_user@elingo.test", Role.USER);
        userToken = jwtService.generateAccessToken(reporterUser.getId().toString(), reporterUser.getRole().name());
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

    private Report persistReport(User reporter, ReportTargetType targetType, Long targetId,
                                 ReportStatus status, String evidenceImage) {
        Report report = reportRepository.save(Report.builder()
                .reporter(reporter)
                .targetType(targetType)
                .targetId(targetId)
                .description("Reported violation")
                .status(status)
                .build());
        if (evidenceImage != null) {
            reportImageRepository.save(ReportImage.builder()
                    .report(report)
                    .imageUrl(evidenceImage)
                    .build());
        }
        return report;
    }

    private List<AdminAuditLog> findReportAudits(Long reportId) {
        return adminAuditRepository.findAll().stream()
                .filter(log -> log.getTargetType() == AdminAuditTargetType.REPORT
                        && String.valueOf(reportId).equals(log.getTargetId()))
                .toList();
    }

    // ─────────────────────── searchReports ───────────────────────

    @Nested
    @DisplayName("searchReports")
    class SearchReportsTests {

        @Test
        @DisplayName("Search reports: Success - combined filters return matching report with evidence images")
        void testSearchReports_Success_CombinedFilters() throws Exception {
            Report matched = persistReport(reporterUser, ReportTargetType.POST, 105L,
                    ReportStatus.PENDING, "uploads/1/evidence.png");
            persistReport(reporterUser, ReportTargetType.COMMENT, 200L, ReportStatus.RESOLVED, null);

            entityManager.flush();
            entityManager.clear();

            LocalDate today = LocalDate.now();
            mockMvc.perform(get(BASE_URL)
                            .param("status", "PENDING")
                            .param("targetType", "POST")
                            .param("reporterId", reporterUser.getId().toString())
                            .param("targetId", "105")
                            .param("createdFrom", today.minusDays(1).toString())
                            .param("createdTo", today.plusDays(1).toString())
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.page").value(1))
                    .andExpect(jsonPath("$.data.content", hasSize(1)))
                    .andExpect(jsonPath("$.data.content[0].id").value(matched.getId()))
                    .andExpect(jsonPath("$.data.content[0].targetType").value("POST"))
                    .andExpect(jsonPath("$.data.content[0].imageUrls", hasSize(1)));
        }

        @Test
        @DisplayName("Search reports: Fail - invalid date range returns 400 INVALID_DATE_RANGE")
        void testSearchReports_Fail_InvalidDateRange() throws Exception {
            LocalDate today = LocalDate.now();
            mockMvc.perform(get(BASE_URL)
                            .param("createdFrom", today.toString())
                            .param("createdTo", today.minusDays(1).toString())
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors[0].code").value("INVALID_DATE_RANGE"));
        }

        @Test
        @DisplayName("Search reports: Fail - disallowed sort returns 400 INVALID_SORT")
        void testSearchReports_Fail_InvalidSort() throws Exception {
            mockMvc.perform(get(BASE_URL)
                            .param("sort", "description,asc")
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors[0].code").value("INVALID_SORT"));
        }

        @Test
        @DisplayName("Search reports: Fail - security checks return 403/401")
        void testSearchReports_Fail_Security() throws Exception {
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

    // ─────────────────────── getReportById ───────────────────────

    @Nested
    @DisplayName("getReportById")
    class GetReportByIdTests {

        @Test
        @DisplayName("Get report by ID: Success - returns report details and evidence images")
        void testGetReportById_Success() throws Exception {
            Report report = persistReport(reporterUser, ReportTargetType.USER, 50L,
                    ReportStatus.PENDING, "uploads/1/shot.png");

            entityManager.flush();
            entityManager.clear();

            mockMvc.perform(get(BASE_URL + "/{reportId}", report.getId())
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.id").value(report.getId()))
                    .andExpect(jsonPath("$.data.targetType").value("USER"))
                    .andExpect(jsonPath("$.data.targetId").value(50))
                    .andExpect(jsonPath("$.data.imageUrls", hasSize(1)));
        }

        @Test
        @DisplayName("Get report by ID: Fail - non-positive ID returns 400 INVALID_REQUEST")
        void testGetReportById_Fail_InvalidId() throws Exception {
            mockMvc.perform(get(BASE_URL + "/{reportId}", 0L)
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors[0].code").value("INVALID_REQUEST"));
        }

        @Test
        @DisplayName("Get report by ID: Fail - not found returns 404 REPORT_NOT_FOUND")
        void testGetReportById_Fail_NotFound() throws Exception {
            mockMvc.perform(get(BASE_URL + "/{reportId}", 999999L)
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.errors[0].code").value("REPORT_NOT_FOUND"));
        }
    }

    // ─────────────────────── resolveReport ───────────────────────

    @Nested
    @DisplayName("resolveReport")
    class ResolveReportTests {

        @Test
        @DisplayName("Resolve report: Success - marks PENDING as RESOLVED, emits NotificationEvent, records REPORT_RESOLVE audit")
        void testResolveReport_Success() throws Exception {
            Report report = persistReport(reporterUser, ReportTargetType.POST, 88L,
                    ReportStatus.PENDING, "uploads/1/proof.png");
            entityManager.flush();
            entityManager.clear();

            String note = "Removed violating post";
            mockMvc.perform(put(BASE_URL + "/{reportId}/resolve", report.getId())
                            .header("Authorization", "Bearer " + adminToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(new ResolveReportRequest(note))))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.status").value("RESOLVED"))
                    .andExpect(jsonPath("$.data.resolutionNote").value(note))
                    .andExpect(jsonPath("$.data.resolvedById").value(adminUser.getId()))
                    .andExpect(jsonPath("$.data.resolvedAt").isNotEmpty());

            entityManager.flush();
            entityManager.clear();

            Report saved = reportRepository.findById(report.getId()).orElseThrow();
            assertThat(saved.getStatus()).isEqualTo(ReportStatus.RESOLVED);
            assertThat(saved.getResolvedBy().getId()).isEqualTo(adminUser.getId());
            assertThat(saved.getResolutionNote()).isEqualTo(note);

            assertThat(applicationEvents.stream(NotificationEvent.class).count()).isEqualTo(1);

            List<AdminAuditLog> audits = findReportAudits(report.getId());
            assertThat(audits).hasSize(1);
            assertThat(audits.getFirst().getAction()).isEqualTo(AdminAuditAction.REPORT_RESOLVE);
            assertThat(audits.getFirst().getDetail()).isEqualTo(note);
        }

        @Test
        @DisplayName("Resolve report: Fail - already resolved returns 400 REPORT_ALREADY_RESOLVED")
        void testResolveReport_Fail_AlreadyResolved() throws Exception {
            Report report = persistReport(reporterUser, ReportTargetType.POST, 89L, ReportStatus.RESOLVED, null);
            entityManager.flush();
            entityManager.clear();

            mockMvc.perform(put(BASE_URL + "/{reportId}/resolve", report.getId())
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors[0].code").value("REPORT_ALREADY_RESOLVED"));

            assertThat(findReportAudits(report.getId())).isEmpty();
        }

        @Test
        @DisplayName("Resolve report: Fail - regular USER role returns 403 UNAUTHORIZED")
        void testResolveReport_Fail_ForbiddenForRegularUser() throws Exception {
            Report report = persistReport(reporterUser, ReportTargetType.POST, 90L, ReportStatus.PENDING, null);
            entityManager.flush();
            entityManager.clear();

            mockMvc.perform(put(BASE_URL + "/{reportId}/resolve", report.getId())
                            .header("Authorization", "Bearer " + userToken))
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.errors[0].code").value("UNAUTHORIZED"));
        }
    }

    // ─────────────────────── rejectReport ───────────────────────

    @Nested
    @DisplayName("rejectReport")
    class RejectReportTests {

        @Test
        @DisplayName("Reject report: Success - marks PENDING as REJECTED without notification, records REPORT_REJECT audit")
        void testRejectReport_Success() throws Exception {
            Report report = persistReport(reporterUser, ReportTargetType.COMMENT, 77L, ReportStatus.PENDING, null);
            entityManager.flush();
            entityManager.clear();

            String reason = "No guideline violation found";
            mockMvc.perform(put(BASE_URL + "/{reportId}/reject", report.getId())
                            .header("Authorization", "Bearer " + adminToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(new RejectReportRequest(reason))))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.status").value("REJECTED"))
                    .andExpect(jsonPath("$.data.resolutionNote").value(reason));

            entityManager.flush();
            entityManager.clear();

            Report saved = reportRepository.findById(report.getId()).orElseThrow();
            assertThat(saved.getStatus()).isEqualTo(ReportStatus.REJECTED);
            assertThat(applicationEvents.stream(NotificationEvent.class).count()).isZero();

            List<AdminAuditLog> audits = findReportAudits(report.getId());
            assertThat(audits).hasSize(1);
            assertThat(audits.getFirst().getAction()).isEqualTo(AdminAuditAction.REPORT_REJECT);
            assertThat(audits.getFirst().getDetail()).isEqualTo(reason);
        }

        @Test
        @DisplayName("Reject report: Fail - blank resolutionNote returns 400 INVALID_REQUEST")
        void testRejectReport_Fail_BlankReason() throws Exception {
            Report report = persistReport(reporterUser, ReportTargetType.COMMENT, 78L, ReportStatus.PENDING, null);
            entityManager.flush();
            entityManager.clear();

            mockMvc.perform(put(BASE_URL + "/{reportId}/reject", report.getId())
                            .header("Authorization", "Bearer " + adminToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(new RejectReportRequest("  "))))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors[0].code").value("INVALID_REQUEST"));

            assertThat(findReportAudits(report.getId())).isEmpty();
        }

        @Test
        @DisplayName("Reject report: Fail - already rejected returns 400 REPORT_ALREADY_RESOLVED")
        void testRejectReport_Fail_AlreadyRejected() throws Exception {
            Report report = persistReport(reporterUser, ReportTargetType.COMMENT, 79L, ReportStatus.REJECTED, null);
            entityManager.flush();
            entityManager.clear();

            mockMvc.perform(put(BASE_URL + "/{reportId}/reject", report.getId())
                            .header("Authorization", "Bearer " + adminToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(new RejectReportRequest("Duplicate"))))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors[0].code").value("REPORT_ALREADY_RESOLVED"));
        }
    }
}
