package com.elingo.learning.shadowing;

import com.elingo.BaseIntegrationTest;
import com.elingo.auth.service.JwtService;
import com.elingo.common.event.FileAttachedEvent;
import com.elingo.common.event.FileDeletedEvent;
import com.elingo.common.event.XpGainedEvent;
import com.elingo.gamification.entity.XpSource;
import com.elingo.learning.lesson.entity.Lesson;
import com.elingo.learning.lesson.entity.LessonSegment;
import com.elingo.learning.lesson.entity.LessonStatus;
import com.elingo.learning.lesson.entity.UserSegmentProgress;
import com.elingo.learning.lesson.repository.LessonRepository;
import com.elingo.learning.lesson.repository.LessonSegmentRepository;
import com.elingo.learning.lesson.repository.SegmentWordAccuracyRepository;
import com.elingo.learning.lesson.repository.UserSegmentProgressRepository;
import com.elingo.learning.shadowing.dto.request.UpdateShadowingProgressRequest;
import com.elingo.learning.shadowing.dto.request.WordAccuracyItem;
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

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@RecordApplicationEvents
public class ShadowingIntegrationTest extends BaseIntegrationTest {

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
    private UserSegmentProgressRepository userSegmentProgressRepository;

    @Autowired
    private SegmentWordAccuracyRepository segmentWordAccuracyRepository;

    @Autowired
    private JwtService jwtService;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private EntityManager entityManager;

    @Autowired
    private ApplicationEvents applicationEvents;

    private User regularUser;
    private User otherUser;
    private String userToken;

    @BeforeEach
    void setUp() {
        regularUser = userRepository.save(User.builder()
                .username("shad_learner")
                .email("shad_learner@elingo.test")
                .passwordHash(passwordEncoder.encode("Password123@"))
                .fullName("Shadowing Learner")
                .role(Role.USER)
                .isActive(true)
                .isVerified(true)
                .build());
        userToken = jwtService.generateAccessToken(regularUser.getId().toString(), regularUser.getRole().name());

        otherUser = userRepository.save(User.builder()
                .username("shad_other")
                .email("shad_other@elingo.test")
                .passwordHash(passwordEncoder.encode("Password123@"))
                .fullName("Other Learner")
                .role(Role.USER)
                .isActive(true)
                .isVerified(true)
                .build());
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
    @DisplayName("PATCH /lessons/{lessonId}/segments/{segmentId}/shadowing-progress")
    class ShadowingProgressTests {

        @Test
        @DisplayName("Submit shadowing progress: Success promotes audio, saves word accuracy, and publishes events")
        void testSubmitShadowing_SuccessAndAudioReplaced() throws Exception {
            Lesson lesson = persistLesson("Shadowing Lesson", "shadowing-lesson", LessonStatus.PUBLISHED, false);
            LessonSegment segment = persistSegment(lesson, 2000, 6000, "Good morning!", "good morning");

            String firstKey = "verified/" + regularUser.getId() + "/" + UUID.randomUUID() + ".mp3";
            UpdateShadowingProgressRequest firstReq = new UpdateShadowingProgressRequest(
                    1,
                    90,
                    List.of(
                            new WordAccuracyItem("good", new BigDecimal("92.50")),
                            new WordAccuracyItem("morning", new BigDecimal("88.00"))
                    ),
                    firstKey
            );

            mockMvc.perform(patch("/lessons/{lessonId}/segments/{segmentId}/shadowing-progress", lesson.getId(), segment.getId())
                            .header("Authorization", "Bearer " + userToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(firstReq)))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.score").value(90))
                    .andExpect(jsonPath("$.data.passed").value(true));

            entityManager.flush();
            entityManager.clear();

            UserSegmentProgress segProg = userSegmentProgressRepository
                    .findByUserIdAndSegmentId(regularUser.getId(), segment.getId())
                    .orElseThrow();
            assertThat(segProg.getShadowingBestScore()).isEqualByComparingTo("90.00");
            assertThat(segProg.getShadowingLatestAudioUrl()).startsWith("uploads/" + regularUser.getId() + "/");
            assertThat(segmentWordAccuracyRepository.findAllByUserSegmentProgressIdOrderByIdAsc(segProg.getId())).hasSize(2);

            assertThat(applicationEvents.stream(FileAttachedEvent.class)).hasSize(1);
            assertThat(applicationEvents.stream(XpGainedEvent.class)
                    .filter(e -> e.xpSource() == XpSource.SEGMENT_SHADOWING && e.refId() == segment.getId()))
                    .hasSize(1);

            // Replace with new audio -> should publish FileDeletedEvent for the old uploads/ key
            String secondKey = "verified/" + regularUser.getId() + "/" + UUID.randomUUID() + ".mp3";
            UpdateShadowingProgressRequest secondReq = new UpdateShadowingProgressRequest(
                    2,
                    85,
                    List.of(new WordAccuracyItem("good", new BigDecimal("85.00"))),
                    secondKey
            );

            mockMvc.perform(patch("/lessons/{lessonId}/segments/{segmentId}/shadowing-progress", lesson.getId(), segment.getId())
                            .header("Authorization", "Bearer " + userToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(secondReq)))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true));

            assertThat(applicationEvents.stream(FileDeletedEvent.class)).hasSize(1);
        }

        @Test
        @DisplayName("Submit shadowing progress: Fail when audio key belongs to another user")
        void testSubmitShadowing_FailAudioNotOwned() throws Exception {
            Lesson lesson = persistLesson("Owned Audio", "owned-audio", LessonStatus.PUBLISHED, false);
            LessonSegment segment = persistSegment(lesson, 1000, 3000, "Hello", "hello");

            String otherUserKey = "verified/" + otherUser.getId() + "/" + UUID.randomUUID() + ".mp3";
            UpdateShadowingProgressRequest request = new UpdateShadowingProgressRequest(
                    1, 80, List.of(new WordAccuracyItem("hello", new BigDecimal("80.00"))), otherUserKey
            );

            mockMvc.perform(patch("/lessons/{lessonId}/segments/{segmentId}/shadowing-progress", lesson.getId(), segment.getId())
                            .header("Authorization", "Bearer " + userToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(request)))
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("FILE_ACCESS_DENIED"));
        }

        @Test
        @DisplayName("Submit shadowing progress: Fail when premium lesson is accessed by non-premium user")
        void testSubmitShadowing_FailPremiumRequired() throws Exception {
            Lesson lesson = persistLesson("Premium Shadowing", "premium-shadowing", LessonStatus.PUBLISHED, true);
            LessonSegment segment = persistSegment(lesson, 1000, 3000, "Hello", "hello");

            String key = "verified/" + regularUser.getId() + "/" + UUID.randomUUID() + ".mp3";
            UpdateShadowingProgressRequest request = new UpdateShadowingProgressRequest(
                    1, 80, List.of(new WordAccuracyItem("hello", new BigDecimal("80.00"))), key
            );

            mockMvc.perform(patch("/lessons/{lessonId}/segments/{segmentId}/shadowing-progress", lesson.getId(), segment.getId())
                            .header("Authorization", "Bearer " + userToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(request)))
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("PREMIUM_REQUIRED"));
        }
    }
}
