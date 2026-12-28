package com.elingo.learning.dictation;

import com.elingo.BaseIntegrationTest;
import com.elingo.auth.service.JwtService;
import com.elingo.common.event.XpGainedEvent;
import com.elingo.gamification.entity.XpSource;
import com.elingo.learning.dictation.dto.request.UpdateDictationProgressRequest;
import com.elingo.learning.lesson.entity.Lesson;
import com.elingo.learning.lesson.entity.LessonSegment;
import com.elingo.learning.lesson.entity.LessonStatus;
import com.elingo.learning.lesson.entity.UserLessonProgress;
import com.elingo.learning.lesson.entity.UserSegmentProgress;
import com.elingo.learning.lesson.repository.LessonRepository;
import com.elingo.learning.lesson.repository.LessonSegmentRepository;
import com.elingo.learning.lesson.repository.UserLessonProgressRepository;
import com.elingo.learning.lesson.repository.UserSegmentProgressRepository;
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

import java.time.LocalDateTime;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@RecordApplicationEvents
public class DictationIntegrationTest extends BaseIntegrationTest {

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
    private UserLessonProgressRepository userLessonProgressRepository;

    @Autowired
    private UserSegmentProgressRepository userSegmentProgressRepository;

    @Autowired
    private JwtService jwtService;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private EntityManager entityManager;

    @Autowired
    private ApplicationEvents applicationEvents;

    private User regularUser;
    private String userToken;

    @BeforeEach
    void setUp() {
        regularUser = userRepository.save(User.builder()
                .username("dict_learner")
                .email("dict_learner@elingo.test")
                .passwordHash(passwordEncoder.encode("Password123@"))
                .fullName("Dictation Learner")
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
                .description("Lesson description for " + title)
                .isPremium(isPremium)
                .status(status)
                .publishedAt(status == LessonStatus.PUBLISHED ? LocalDateTime.now() : null)
                .durationMs(180000)
                .sourceUrl("https://www.youtube.com/watch?v=dQw4w9WgXcQ")
                .build());
    }

    private LessonSegment persistSegment(Lesson lesson, int startMs, int endMs, String original, String normalized) {
        return lessonSegmentRepository.save(LessonSegment.builder()
                .lesson(lesson)
                .startMs(startMs)
                .endMs(endMs)
                .transcriptOriginal(original)
                .transcriptNormalized(normalized)
                .translation("Vietnamese translation")
                .build());
    }

    @Nested
    @DisplayName("PATCH /lessons/{lessonId}/segments/{segmentId}/dictation-progress")
    class DictationProgressTests {

        @Test
        @DisplayName("Submit dictation progress: Success persists progress and publishes XpGainedEvent once")
        void testSubmitDictation_SuccessAndBestScorePreserved() throws Exception {
            Lesson lesson = persistLesson("Dictation Lesson", "dictation-lesson", LessonStatus.PUBLISHED, false);
            LessonSegment segment = persistSegment(lesson, 1000, 4000, "Hello world today!", "hello world today");

            UpdateDictationProgressRequest firstReq = new UpdateDictationProgressRequest(1, 0);
            mockMvc.perform(patch("/lessons/{lessonId}/segments/{segmentId}/dictation-progress", lesson.getId(), segment.getId())
                            .header("Authorization", "Bearer " + userToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(firstReq)))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.score").value(100))
                    .andExpect(jsonPath("$.data.passed").value(true));

            entityManager.flush();
            entityManager.clear();

            UserSegmentProgress segProg = userSegmentProgressRepository
                    .findByUserIdAndSegmentId(regularUser.getId(), segment.getId())
                    .orElseThrow();
            assertThat(segProg.getDictationBestScore()).isEqualByComparingTo("100.00");
            assertThat(segProg.getDictationAttemptCount()).isEqualTo(1);

            UserLessonProgress lessonProg = userLessonProgressRepository
                    .findByUserIdAndLessonId(regularUser.getId(), lesson.getId())
                    .orElseThrow();
            assertThat(lessonProg.getDictationLastStartMs()).isEqualTo(1000);

            assertThat(applicationEvents.stream(XpGainedEvent.class)
                    .filter(e -> e.xpSource() == XpSource.SEGMENT_DICTATION && e.refId() == segment.getId()))
                    .hasSize(1);

            // Second attempt with many hints (lower score) should not lower bestScore or emit another XP event
            UpdateDictationProgressRequest secondReq = new UpdateDictationProgressRequest(2, 3);
            mockMvc.perform(patch("/lessons/{lessonId}/segments/{segmentId}/dictation-progress", lesson.getId(), segment.getId())
                            .header("Authorization", "Bearer " + userToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(secondReq)))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true));

            entityManager.flush();
            entityManager.clear();

            UserSegmentProgress updatedProg = userSegmentProgressRepository
                    .findByUserIdAndSegmentId(regularUser.getId(), segment.getId())
                    .orElseThrow();
            assertThat(updatedProg.getDictationBestScore()).isEqualByComparingTo("100.00");
            assertThat(updatedProg.getDictationAttemptCount()).isEqualTo(2);

            assertThat(applicationEvents.stream(XpGainedEvent.class)
                    .filter(e -> e.xpSource() == XpSource.SEGMENT_DICTATION && e.refId() == segment.getId()))
                    .hasSize(1);
        }

        @Test
        @DisplayName("Submit dictation progress: Fail when unauthenticated")
        void testSubmitDictation_FailUnauthenticated() throws Exception {
            Lesson lesson = persistLesson("Auth Dictation", "auth-dictation", LessonStatus.PUBLISHED, false);
            LessonSegment segment = persistSegment(lesson, 1000, 3000, "Hello", "hello");

            mockMvc.perform(patch("/lessons/{lessonId}/segments/{segmentId}/dictation-progress", lesson.getId(), segment.getId())
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(new UpdateDictationProgressRequest(1, 0))))
                    .andExpect(status().isForbidden());
        }

        @Test
        @DisplayName("Submit dictation progress: Fail when segment belongs to another lesson")
        void testSubmitDictation_FailSegmentMismatch() throws Exception {
            Lesson lesson1 = persistLesson("Lesson One", "lesson-one", LessonStatus.PUBLISHED, false);
            Lesson lesson2 = persistLesson("Lesson Two", "lesson-two", LessonStatus.PUBLISHED, false);
            LessonSegment seg2 = persistSegment(lesson2, 1000, 3000, "Hello", "hello");

            mockMvc.perform(patch("/lessons/{lessonId}/segments/{segmentId}/dictation-progress", lesson1.getId(), seg2.getId())
                            .header("Authorization", "Bearer " + userToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(new UpdateDictationProgressRequest(1, 0))))
                    .andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("LESSON_SEGMENT_NOT_FOUND"));
        }

        @Test
        @DisplayName("Submit dictation progress: Fail on invalid DTO values")
        void testSubmitDictation_FailValidation() throws Exception {
            Lesson lesson = persistLesson("Val Dictation", "val-dictation", LessonStatus.PUBLISHED, false);
            LessonSegment segment = persistSegment(lesson, 1000, 3000, "Hello", "hello");

            mockMvc.perform(patch("/lessons/{lessonId}/segments/{segmentId}/dictation-progress", lesson.getId(), segment.getId())
                            .header("Authorization", "Bearer " + userToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(new UpdateDictationProgressRequest(0, -1))))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.success").value(false));
        }
    }
}
