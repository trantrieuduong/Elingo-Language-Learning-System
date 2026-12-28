package com.elingo.progress;

import com.elingo.BaseIntegrationTest;
import com.elingo.auth.service.JwtService;
import com.elingo.gamification.entity.XpEvent;
import com.elingo.gamification.entity.XpSource;
import com.elingo.gamification.repository.XpEventRepository;
import com.elingo.learning.flashcard.entity.UserCardState;
import com.elingo.learning.flashcard.repository.UserCardStateRepository;
import com.elingo.learning.lesson.entity.Lesson;
import com.elingo.learning.lesson.entity.LessonSegment;
import com.elingo.learning.lesson.entity.LessonStatus;
import com.elingo.learning.lesson.entity.ProgressStatus;
import com.elingo.learning.lesson.entity.UserLessonProgress;
import com.elingo.learning.lesson.entity.UserSegmentProgress;
import com.elingo.learning.lesson.repository.LessonRepository;
import com.elingo.learning.lesson.repository.LessonSegmentRepository;
import com.elingo.learning.lesson.repository.UserLessonProgressRepository;
import com.elingo.learning.lesson.repository.UserSegmentProgressRepository;
import com.elingo.user.entity.Role;
import com.elingo.user.entity.User;
import com.elingo.user.repository.UserRepository;
import com.elingo.vocabulary.entity.Card;
import com.elingo.vocabulary.repository.CardRepository;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

public class ProgressIntegrationTest extends BaseIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private EntityManager entityManager;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private CardRepository cardRepository;

    @Autowired
    private UserCardStateRepository userCardStateRepository;

    @Autowired
    private LessonRepository lessonRepository;

    @Autowired
    private LessonSegmentRepository lessonSegmentRepository;

    @Autowired
    private UserLessonProgressRepository userLessonProgressRepository;

    @Autowired
    private UserSegmentProgressRepository userSegmentProgressRepository;

    @Autowired
    private XpEventRepository xpEventRepository;

    @Autowired
    private JwtService jwtService;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private User testUser;
    private User otherUser;
    private String authToken;

    @BeforeEach
    void setUp() {
        testUser = persistUser("progress_user", "progress_user@elingo.test");
        otherUser = persistUser("other_progress_user", "other_progress_user@elingo.test");
        authToken = jwtService.generateAccessToken(testUser.getId().toString(), testUser.getRole().name());
    }

    private User persistUser(String username, String email) {
        return userRepository.save(User.builder()
                .username(username)
                .email(email)
                .passwordHash(passwordEncoder.encode("Password123@"))
                .fullName(username)
                .role(Role.USER)
                .isActive(true)
                .isVerified(true)
                .build());
    }

    private Card persistCard(String term) {
        return cardRepository.save(Card.builder()
                .term(term)
                .translation("Nghia " + term)
                .order(1)
                .build());
    }

    private Lesson persistLesson(String title, String slug) {
        return lessonRepository.save(Lesson.builder()
                .title(title)
                .slug(slug)
                .status(LessonStatus.PUBLISHED)
                .sourceUrl("https://cdn.elingo.test/lessons/" + slug + ".mp3")
                .isPremium(false)
                .build());
    }

    private LessonSegment persistSegment(Lesson lesson, int startMs, int endMs, String transcript) {
        return lessonSegmentRepository.save(LessonSegment.builder()
                .lesson(lesson)
                .startMs(startMs)
                .endMs(endMs)
                .transcriptOriginal(transcript)
                .transcriptNormalized(transcript.toLowerCase())
                .build());
    }

    private void flushAndClear() {
        entityManager.flush();
        entityManager.clear();
    }

    @Nested
    @DisplayName("getProgressOverview")
    class GetProgressOverviewTests {

        @Test
        @DisplayName("Get progress overview: Success when progress is empty")
        void testGetProgressOverview_Success_EmptyProgress() throws Exception {
            mockMvc.perform(get("/progress/overview")
                            .header("Authorization", "Bearer " + authToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.totalLearnedCards").value(0))
                    .andExpect(jsonPath("$.data.totalCompletedSegments").value(0))
                    .andExpect(jsonPath("$.data.totalStudyMinutes").value(0));
        }

        @Test
        @DisplayName("Get progress overview: Success with learned cards and segment attempts")
        void testGetProgressOverview_Success_WithProgressData() throws Exception {
            Card c1 = persistCard("apple");
            Card c2 = persistCard("banana");
            Card c3 = persistCard("cherry");

            // Learned (nextReviewAt != null)
            userCardStateRepository.save(UserCardState.builder()
                    .user(testUser)
                    .card(c1)
                    .srsNextReviewAt(LocalDateTime.now().plusDays(1))
                    .build());
            // Learned (flagsHidden == true)
            userCardStateRepository.save(UserCardState.builder()
                    .user(testUser)
                    .card(c2)
                    .flagsHidden(true)
                    .build());
            // Not learned yet (starred only)
            userCardStateRepository.save(UserCardState.builder()
                    .user(testUser)
                    .card(c3)
                    .flagsStarred(true)
                    .build());
            // Other user's card state (must not be counted)
            userCardStateRepository.save(UserCardState.builder()
                    .user(otherUser)
                    .card(c1)
                    .flagsHidden(true)
                    .build());

            Lesson lesson = persistLesson("Daily Conversation", "daily-conversation-overview");
            // 60,000 ms (1 minute) segment with 2 attempts -> 120,000 ms (2 minutes)
            LessonSegment seg1 = persistSegment(lesson, 0, 60_000, "Hello world");
            // 30,000 ms segment with 0 attempts -> not completed, 0 ms
            LessonSegment seg2 = persistSegment(lesson, 60_000, 90_000, "How are you");

            userSegmentProgressRepository.save(UserSegmentProgress.builder()
                    .user(testUser)
                    .lesson(lesson)
                    .segment(seg1)
                    .dictationAttemptCount(1)
                    .dictationBestScore(new BigDecimal("85.00"))
                    .shadowingAttemptCount(1)
                    .shadowingBestScore(new BigDecimal("90.00"))
                    .build());
            userSegmentProgressRepository.save(UserSegmentProgress.builder()
                    .user(testUser)
                    .lesson(lesson)
                    .segment(seg2)
                    .dictationAttemptCount(0)
                    .shadowingAttemptCount(0)
                    .build());
            // Other user's segment progress (must not be counted)
            userSegmentProgressRepository.save(UserSegmentProgress.builder()
                    .user(otherUser)
                    .lesson(lesson)
                    .segment(seg1)
                    .dictationAttemptCount(5)
                    .build());

            flushAndClear();

            mockMvc.perform(get("/progress/overview")
                            .header("Authorization", "Bearer " + authToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.totalLearnedCards").value(2))
                    .andExpect(jsonPath("$.data.totalCompletedSegments").value(1))
                    .andExpect(jsonPath("$.data.totalStudyMinutes").value(2));
        }

        @Test
        @DisplayName("Get progress overview: Fail because unauthenticated")
        void testGetProgressOverview_Fail_Unauthenticated() throws Exception {
            mockMvc.perform(get("/progress/overview"))
                    .andExpect(status().isForbidden());
        }
    }

    @Nested
    @DisplayName("getSkillProgress")
    class GetSkillProgressTests {

        @Test
        @DisplayName("Get skill progress: Success when progress is empty")
        void testGetSkillProgress_Success_EmptyProgress() throws Exception {
            mockMvc.perform(get("/progress/skills")
                            .header("Authorization", "Bearer " + authToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.flashcard.masteredCards").value(0))
                    .andExpect(jsonPath("$.data.flashcard.dueCards").value(0))
                    .andExpect(jsonPath("$.data.flashcard.starredCards").value(0))
                    .andExpect(jsonPath("$.data.dictation.completedLessons").value(0))
                    .andExpect(jsonPath("$.data.dictation.inProgressLessons").value(0))
                    .andExpect(jsonPath("$.data.dictation.completedSegments").value(0))
                    .andExpect(jsonPath("$.data.dictation.averageScore").value(0.0))
                    .andExpect(jsonPath("$.data.dictation.totalAttempts").value(0))
                    .andExpect(jsonPath("$.data.dictation.totalStudyMinutes").value(0))
                    .andExpect(jsonPath("$.data.shadowing.completedLessons").value(0))
                    .andExpect(jsonPath("$.data.shadowing.inProgressLessons").value(0))
                    .andExpect(jsonPath("$.data.shadowing.completedSegments").value(0))
                    .andExpect(jsonPath("$.data.shadowing.averageScore").value(0.0))
                    .andExpect(jsonPath("$.data.shadowing.totalAttempts").value(0))
                    .andExpect(jsonPath("$.data.shadowing.totalStudyMinutes").value(0));
        }

        @Test
        @DisplayName("Get skill progress: Success with flashcard, dictation and shadowing progress")
        void testGetSkillProgress_Success_WithProgressData() throws Exception {
            Card c1 = persistCard("focus");
            Card c2 = persistCard("achieve");
            Card c3 = persistCard("improve");

            // Mastered + starred
            userCardStateRepository.save(UserCardState.builder()
                    .user(testUser)
                    .card(c1)
                    .flagsHidden(true)
                    .flagsStarred(true)
                    .srsNextReviewAt(LocalDateTime.now().minusDays(2))
                    .build());
            // Due (not hidden, nextReviewAt <= now)
            userCardStateRepository.save(UserCardState.builder()
                    .user(testUser)
                    .card(c2)
                    .flagsHidden(false)
                    .flagsStarred(false)
                    .srsNextReviewAt(LocalDateTime.now().minusHours(1))
                    .build());
            // Starred, not due
            userCardStateRepository.save(UserCardState.builder()
                    .user(testUser)
                    .card(c3)
                    .flagsHidden(false)
                    .flagsStarred(true)
                    .srsNextReviewAt(LocalDateTime.now().plusDays(3))
                    .build());

            Lesson lesson1 = persistLesson("Lesson One", "lesson-one-skills");
            Lesson lesson2 = persistLesson("Lesson Two", "lesson-two-skills");

            userLessonProgressRepository.save(UserLessonProgress.builder()
                    .user(testUser)
                    .lesson(lesson1)
                    .dictationStatus(ProgressStatus.COMPLETED)
                    .shadowingStatus(ProgressStatus.IN_PROGRESS)
                    .build());
            userLessonProgressRepository.save(UserLessonProgress.builder()
                    .user(testUser)
                    .lesson(lesson2)
                    .dictationStatus(ProgressStatus.IN_PROGRESS)
                    .shadowingStatus(ProgressStatus.COMPLETED)
                    .build());

            // 60,000 ms segment
            LessonSegment seg1 = persistSegment(lesson1, 0, 60_000, "First segment");
            // 30,000 ms segment
            LessonSegment seg2 = persistSegment(lesson2, 0, 30_000, "Second segment");

            userSegmentProgressRepository.save(UserSegmentProgress.builder()
                    .user(testUser)
                    .lesson(lesson1)
                    .segment(seg1)
                    .dictationAttemptCount(2) // 120,000 ms = 2 min
                    .dictationBestScore(new BigDecimal("80.00"))
                    .shadowingAttemptCount(1) // 60,000 ms = 1 min
                    .shadowingBestScore(new BigDecimal("92.50"))
                    .build());
            userSegmentProgressRepository.save(UserSegmentProgress.builder()
                    .user(testUser)
                    .lesson(lesson2)
                    .segment(seg2)
                    .dictationAttemptCount(1) // 30,000 ms -> total 150,000 ms = 2 min
                    .dictationBestScore(new BigDecimal("90.00"))
                    .shadowingAttemptCount(0)
                    .build());

            flushAndClear();

            mockMvc.perform(get("/progress/skills")
                            .header("Authorization", "Bearer " + authToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.flashcard.masteredCards").value(1))
                    .andExpect(jsonPath("$.data.flashcard.dueCards").value(1))
                    .andExpect(jsonPath("$.data.flashcard.starredCards").value(2))
                    .andExpect(jsonPath("$.data.dictation.completedLessons").value(1))
                    .andExpect(jsonPath("$.data.dictation.inProgressLessons").value(1))
                    .andExpect(jsonPath("$.data.dictation.completedSegments").value(2))
                    .andExpect(jsonPath("$.data.dictation.averageScore").value(85.0))
                    .andExpect(jsonPath("$.data.dictation.totalAttempts").value(3))
                    .andExpect(jsonPath("$.data.dictation.totalStudyMinutes").value(2))
                    .andExpect(jsonPath("$.data.shadowing.completedLessons").value(1))
                    .andExpect(jsonPath("$.data.shadowing.inProgressLessons").value(1))
                    .andExpect(jsonPath("$.data.shadowing.completedSegments").value(1))
                    .andExpect(jsonPath("$.data.shadowing.averageScore").value(92.5))
                    .andExpect(jsonPath("$.data.shadowing.totalAttempts").value(1))
                    .andExpect(jsonPath("$.data.shadowing.totalStudyMinutes").value(1));
        }

        @Test
        @DisplayName("Get skill progress: Fail because unauthenticated")
        void testGetSkillProgress_Fail_Unauthenticated() throws Exception {
            mockMvc.perform(get("/progress/skills"))
                    .andExpect(status().isForbidden());
        }
    }

    @Nested
    @DisplayName("getDailyStudyProgress")
    class GetDailyStudyProgressTests {

        @Test
        @DisplayName("Get daily study progress: Success with default days excluding ADMIN_ADJUST")
        void testGetDailyStudyProgress_Success_DefaultDays() throws Exception {
            xpEventRepository.save(XpEvent.builder()
                    .user(testUser)
                    .source(XpSource.FLASHCARD_REVIEW)
                    .amount(10)
                    .build());
            xpEventRepository.save(XpEvent.builder()
                    .user(testUser)
                    .source(XpSource.SEGMENT_DICTATION)
                    .amount(15)
                    .build());
            xpEventRepository.save(XpEvent.builder()
                    .user(testUser)
                    .source(XpSource.SEGMENT_SHADOWING)
                    .amount(20)
                    .build());
            xpEventRepository.save(XpEvent.builder()
                    .user(testUser)
                    .source(XpSource.BATTLE_WIN)
                    .amount(30)
                    .build());
            // ADMIN_ADJUST must be excluded from daily study progress
            xpEventRepository.save(XpEvent.builder()
                    .user(testUser)
                    .source(XpSource.ADMIN_ADJUST)
                    .amount(100)
                    .build());
            // Other user's XP event must not be included
            xpEventRepository.save(XpEvent.builder()
                    .user(otherUser)
                    .source(XpSource.FLASHCARD_REVIEW)
                    .amount(50)
                    .build());

            flushAndClear();

            String todayStr = LocalDate.now().toString();

            mockMvc.perform(get("/progress/daily")
                            .header("Authorization", "Bearer " + authToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data", hasSize(7)))
                    .andExpect(jsonPath("$.data[0].date").value(LocalDate.now().minusDays(6).toString()))
                    .andExpect(jsonPath("$.data[6].date").value(todayStr))
                    .andExpect(jsonPath("$.data[6].flashcardCount").value(1))
                    .andExpect(jsonPath("$.data[6].dictationCount").value(1))
                    .andExpect(jsonPath("$.data[6].shadowingCount").value(1))
                    .andExpect(jsonPath("$.data[6].battleCount").value(1))
                    .andExpect(jsonPath("$.data[6].totalActivities").value(4))
                    .andExpect(jsonPath("$.data[6].xpEarned").value(75));
        }

        @Test
        @DisplayName("Get daily study progress: Fail because unauthenticated")
        void testGetDailyStudyProgress_Fail_Unauthenticated() throws Exception {
            mockMvc.perform(get("/progress/daily"))
                    .andExpect(status().isForbidden());
        }
    }
}
