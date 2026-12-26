package com.elingo.admin.content;

import com.elingo.BaseIntegrationTest;
import com.elingo.admin.audit.entity.AdminAuditAction;
import com.elingo.admin.audit.entity.AdminAuditLog;
import com.elingo.admin.audit.entity.AdminAuditTargetType;
import com.elingo.admin.audit.repository.AdminAuditRepository;
import com.elingo.auth.service.JwtService;
import com.elingo.learning.lesson.dto.request.CreateLessonSegmentRequest;
import com.elingo.learning.lesson.dto.request.DeleteLessonSegmentsRequest;
import com.elingo.learning.lesson.dto.request.LessonRequest;
import com.elingo.learning.lesson.dto.request.UpdateLessonSegmentRequest;
import com.elingo.learning.lesson.entity.Lesson;
import com.elingo.learning.lesson.entity.LessonSegment;
import com.elingo.learning.lesson.entity.LessonStatus;
import com.elingo.learning.lesson.repository.LessonRepository;
import com.elingo.learning.lesson.repository.LessonSegmentRepository;
import com.elingo.user.entity.Role;
import com.elingo.user.entity.User;
import com.elingo.user.repository.UserRepository;
import com.elingo.vocabulary.entity.CefrLevel;
import com.elingo.vocabulary.entity.Tag;
import com.elingo.vocabulary.repository.CefrLevelRepository;
import com.elingo.vocabulary.repository.TagRepository;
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

import java.time.LocalDateTime;
import java.util.List;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

public class AdminLessonIntegrationTest extends BaseIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private LessonRepository lessonRepository;

    @Autowired
    private LessonSegmentRepository lessonSegmentRepository;

    @Autowired
    private TagRepository tagRepository;

    @Autowired
    private CefrLevelRepository cefrLevelRepository;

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
    private String userToken;

    @BeforeEach
    void setUp() {
        adminUser = userRepository.save(User.builder()
                .username("admin_lesson_user")
                .email("admin_lesson@elingo.test")
                .passwordHash(passwordEncoder.encode("Password123@"))
                .fullName("Admin Lesson")
                .role(Role.ADMIN)
                .isActive(true)
                .isVerified(true)
                .build());
        adminToken = jwtService.generateAccessToken(adminUser.getId().toString(), adminUser.getRole().name());

        User regularUser = userRepository.save(User.builder()
                .username("regular_lesson_user")
                .email("regular_lesson@elingo.test")
                .passwordHash(passwordEncoder.encode("Password123@"))
                .fullName("Regular User")
                .role(Role.USER)
                .isActive(true)
                .isVerified(true)
                .build());
        userToken = jwtService.generateAccessToken(regularUser.getId().toString(), regularUser.getRole().name());
    }

    private Lesson persistLesson(String title, String slug, LessonStatus status, boolean isPremium) {
        return lessonRepository.save(Lesson.builder()
                .title(title)
                .slug(slug)
                .description("Description for " + title)
                .isPremium(isPremium)
                .status(status)
                .publishedAt(status == LessonStatus.PUBLISHED ? LocalDateTime.now() : null)
                .durationMs(120000)
                .sourceUrl("https://www.youtube.com/watch?v=dQw4w9WgXcQ")
                .build());
    }

    private LessonSegment persistSegment(Lesson lesson, int startMs, int endMs, String transcript) {
        return lessonSegmentRepository.save(LessonSegment.builder()
                .lesson(lesson)
                .startMs(startMs)
                .endMs(endMs)
                .transcriptOriginal(transcript)
                .transcriptNormalized(transcript.toLowerCase())
                .translation("Translation")
                .build());
    }

    private List<AdminAuditLog> findAudits(AdminAuditTargetType targetType, Long targetId) {
        return adminAuditRepository.findAll().stream()
                .filter(log -> log.getTargetType() == targetType && String.valueOf(targetId).equals(log.getTargetId()))
                .toList();
    }

    @Nested
    @DisplayName("GET /admin/lessons - Search and Detail")
    class SearchAndDetailTests {

        @Test
        @DisplayName("Search lessons: Success as Admin filters across statuses")
        void testSearchLessons_Success() throws Exception {
            persistLesson("Coffee Talk", "coffee-talk", LessonStatus.DRAFT, false);
            persistLesson("Coffee Pro", "coffee-pro", LessonStatus.PUBLISHED, true);
            persistLesson("Tea Time", "tea-time", LessonStatus.ARCHIVED, false);

            mockMvc.perform(get("/admin/lessons")
                            .header("Authorization", "Bearer " + adminToken)
                            .param("keyword", "Coffee")
                            .param("status", "DRAFT")
                            .param("page", "1"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.page").value(1))
                    .andExpect(jsonPath("$.data.content", hasSize(1)))
                    .andExpect(jsonPath("$.data.content[0].title").value("Coffee Talk"));
        }

        @Test
        @DisplayName("Search lessons: Fail with 403 when called by regular USER")
        void testSearchLessons_FailForbiddenForUser() throws Exception {
            mockMvc.perform(get("/admin/lessons")
                            .header("Authorization", "Bearer " + userToken))
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.success").value(false));
        }

        @Test
        @DisplayName("Search lessons: Fail with INVALID_SORT on disallowed sort field")
        void testSearchLessons_FailInvalidSort() throws Exception {
            mockMvc.perform(get("/admin/lessons")
                            .header("Authorization", "Bearer " + adminToken)
                            .param("sort", "hackedField,desc"))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("INVALID_SORT"));
        }

        @Test
        @DisplayName("Get lesson by ID: Success for DRAFT, 404 for missing ID")
        void testGetLessonById() throws Exception {
            Lesson draft = persistLesson("Draft Detail", "draft-detail", LessonStatus.DRAFT, false);
            persistSegment(draft, 1000, 3000, "Hello");

            mockMvc.perform(get("/admin/lessons/{lessonId}", draft.getId())
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.status").value("DRAFT"))
                    .andExpect(jsonPath("$.data.segmentCount").value(1));

            mockMvc.perform(get("/admin/lessons/{lessonId}", 999999L)
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.errors[0].code").value("LESSON_NOT_FOUND"));
        }
    }

    @Nested
    @DisplayName("POST & PUT /admin/lessons - Create, Update, and Lifecycle")
    class CreateUpdateLifecycleTests {

        @Test
        @DisplayName("Create lesson: Success creates DRAFT lesson and writes LESSON_CREATE audit")
        void testCreateLesson_Success() throws Exception {
            Tag tag = tagRepository.save(Tag.builder().label("Daily").build());
            CefrLevel a2 = cefrLevelRepository.save(CefrLevel.builder().label("A2").build());

            LessonRequest request = new LessonRequest(
                    "Ordering Food",
                    "Learn how to order food",
                    "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
                    180000,
                    null,
                    false,
                    Set.of(tag.getId()),
                    Set.of(a2.getId())
            );

            mockMvc.perform(post("/admin/lessons")
                            .header("Authorization", "Bearer " + adminToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(request)))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.title").value("Ordering Food"))
                    .andExpect(jsonPath("$.data.status").value("DRAFT"));

            entityManager.flush();
            entityManager.clear();

            Lesson created = lessonRepository.findAll().stream()
                    .filter(l -> "Ordering Food".equals(l.getTitle()))
                    .findFirst()
                    .orElseThrow();

            List<AdminAuditLog> audits = findAudits(AdminAuditTargetType.LESSON, created.getId());
            assertThat(audits).hasSize(1);
            assertThat(audits.getFirst().getAction()).isEqualTo(AdminAuditAction.LESSON_CREATE);
            assertThat(audits.getFirst().getAdminId()).isEqualTo(adminUser.getId());
        }

        @Test
        @DisplayName("Create lesson: Fail with SOURCE_URL_INVALID on non-YouTube URL")
        void testCreateLesson_FailInvalidSourceUrl() throws Exception {
            LessonRequest request = new LessonRequest(
                    "Bad Source",
                    null,
                    "https://example.com/video.mp4",
                    60000,
                    null,
                    false,
                    Set.of(),
                    Set.of()
            );

            mockMvc.perform(post("/admin/lessons")
                            .header("Authorization", "Bearer " + adminToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(request)))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("SOURCE_URL_INVALID"));
        }

        @Test
        @DisplayName("Update lesson: Success preserves status and writes LESSON_UPDATE audit")
        void testUpdateLesson_Success() throws Exception {
            Lesson lesson = persistLesson("Original Title", "original-title", LessonStatus.PUBLISHED, false);

            LessonRequest request = new LessonRequest(
                    "Updated Title",
                    "Updated desc",
                    "https://youtu.be/dQw4w9WgXcQ",
                    240000,
                    null,
                    true,
                    Set.of(),
                    Set.of()
            );

            mockMvc.perform(put("/admin/lessons/{lessonId}", lesson.getId())
                            .header("Authorization", "Bearer " + adminToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(request)))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.title").value("Updated Title"))
                    .andExpect(jsonPath("$.data.status").value("PUBLISHED"))
                    .andExpect(jsonPath("$.data.isPremium").value(true));

            entityManager.flush();
            entityManager.clear();

            assertThat(findAudits(AdminAuditTargetType.LESSON, lesson.getId()))
                    .anyMatch(a -> a.getAction() == AdminAuditAction.LESSON_UPDATE);
        }

        @Test
        @DisplayName("Publish, Archive, Unpublish lifecycle: Validates segment requirement and writes audits")
        void testPublishArchiveUnpublishLifecycle() throws Exception {
            Lesson lesson = persistLesson("Lifecycle Lesson", "lifecycle-lesson", LessonStatus.DRAFT, false);

            // Publish without segments -> 400 LESSON_PUBLISHED_FAILED
            mockMvc.perform(put("/admin/lessons/{lessonId}/publish", lesson.getId())
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors[0].code").value("LESSON_PUBLISHED_FAILED"));

            // Add a segment and publish -> 200 PUBLISHED
            persistSegment(lesson, 1000, 5000, "Segment one");

            mockMvc.perform(put("/admin/lessons/{lessonId}/publish", lesson.getId())
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.status").value("PUBLISHED"))
                    .andExpect(jsonPath("$.data.publishedAt").isNotEmpty());

            // Archive -> 200 ARCHIVED
            mockMvc.perform(put("/admin/lessons/{lessonId}/archive", lesson.getId())
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.status").value("ARCHIVED"));

            // Unpublish -> 200 DRAFT, publishedAt cleared
            mockMvc.perform(put("/admin/lessons/{lessonId}/unpublish", lesson.getId())
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.status").value("DRAFT"))
                    .andExpect(jsonPath("$.data.publishedAt").isEmpty());

            entityManager.flush();
            entityManager.clear();

            List<AdminAuditAction> actions = findAudits(AdminAuditTargetType.LESSON, lesson.getId())
                    .stream().map(AdminAuditLog::getAction).toList();
            assertThat(actions).containsExactlyInAnyOrder(
                    AdminAuditAction.LESSON_PUBLISH,
                    AdminAuditAction.LESSON_ARCHIVE,
                    AdminAuditAction.LESSON_UNPUBLISH
            );
        }
    }

    @Nested
    @DisplayName("Admin Lesson Segments - Create, Update, List, Delete")
    class SegmentManagementTests {

        @Test
        @DisplayName("Create and update segment: Success normalizes transcript and writes audits")
        void testCreateAndUpdateSegment_Success() throws Exception {
            Lesson lesson = persistLesson("Segment Lesson", "segment-lesson", LessonStatus.DRAFT, false);

            CreateLessonSegmentRequest createReq = new CreateLessonSegmentRequest(
                    lesson.getId(), 1000, 5000, "Hi, there!", "Chào bạn!"
            );

            mockMvc.perform(post("/admin/lesson-segments")
                            .header("Authorization", "Bearer " + adminToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(createReq)))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.transcriptNormalized").value("hi there"));

            entityManager.flush();
            entityManager.clear();

            LessonSegment created = lessonSegmentRepository.findAllByLessonIdOrderByStartMsAsc(lesson.getId()).getFirst();
            assertThat(findAudits(AdminAuditTargetType.LESSON_SEGMENT, created.getId()))
                    .anyMatch(a -> a.getAction() == AdminAuditAction.SEGMENT_CREATE);

            UpdateLessonSegmentRequest updateReq = new UpdateLessonSegmentRequest(
                    1500, 5500, "Updated, text!", "Bản dịch mới"
            );

            mockMvc.perform(put("/admin/lesson-segments/{segmentId}", created.getId())
                            .header("Authorization", "Bearer " + adminToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(updateReq)))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.startMs").value(1500))
                    .andExpect(jsonPath("$.data.transcriptNormalized").value("updated text"));

            entityManager.flush();
            entityManager.clear();

            assertThat(findAudits(AdminAuditTargetType.LESSON_SEGMENT, created.getId()))
                    .anyMatch(a -> a.getAction() == AdminAuditAction.SEGMENT_UPDATE);
        }

        @Test
        @DisplayName("Create segment: Rejects invalid range, exceeding duration, and time overlap")
        void testCreateSegment_ValidationErrors() throws Exception {
            Lesson lesson = persistLesson("Time Check", "time-check", LessonStatus.DRAFT, false);
            persistSegment(lesson, 2000, 6000, "Existing");

            // startMs >= endMs
            mockMvc.perform(post("/admin/lesson-segments")
                            .header("Authorization", "Bearer " + adminToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(
                                    new CreateLessonSegmentRequest(lesson.getId(), 5000, 4000, "Bad", "Bad"))))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors[0].code").value("INVALID_SEGMENT_TIME_RANGE"));

            // endMs > lesson.durationMs (120000)
            mockMvc.perform(post("/admin/lesson-segments")
                            .header("Authorization", "Bearer " + adminToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(
                                    new CreateLessonSegmentRequest(lesson.getId(), 10000, 130000, "Too long", "Too long"))))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors[0].code").value("SEGMENT_EXCEEDS_DURATION"));

            // overlaps with [2000, 6000]
            mockMvc.perform(post("/admin/lesson-segments")
                            .header("Authorization", "Bearer " + adminToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(
                                    new CreateLessonSegmentRequest(lesson.getId(), 4000, 8000, "Overlap", "Overlap"))))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors[0].code").value("SEGMENT_TIME_OVERLAP"));
        }

        @Test
        @DisplayName("Delete segments: Blocks deleting last segment of PUBLISHED lesson, succeeds when another remains")
        void testDeleteSegments() throws Exception {
            Lesson lesson = persistLesson("Delete Seg Lesson", "delete-seg-lesson", LessonStatus.PUBLISHED, false);
            LessonSegment seg1 = persistSegment(lesson, 1000, 3000, "One");
            LessonSegment seg2 = persistSegment(lesson, 4000, 7000, "Two");

            // Cannot delete both segments of a PUBLISHED lesson
            mockMvc.perform(delete("/admin/lessons/{lessonId}/segments", lesson.getId())
                            .header("Authorization", "Bearer " + adminToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(
                                    new DeleteLessonSegmentsRequest(Set.of(seg1.getId(), seg2.getId())))))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors[0].code").value("LESSON_SEGMENT_REQUIRED"));

            // Delete seg1 while seg2 remains -> 200
            mockMvc.perform(delete("/admin/lessons/{lessonId}/segments", lesson.getId())
                            .header("Authorization", "Bearer " + adminToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(
                                    new DeleteLessonSegmentsRequest(Set.of(seg1.getId())))))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true));

            entityManager.flush();
            entityManager.clear();

            assertThat(lessonSegmentRepository.findAllByLessonIdOrderByStartMsAsc(lesson.getId())).hasSize(1);
            assertThat(findAudits(AdminAuditTargetType.LESSON, lesson.getId()))
                    .anyMatch(a -> a.getAction() == AdminAuditAction.SEGMENT_DELETE);
        }
    }
}
