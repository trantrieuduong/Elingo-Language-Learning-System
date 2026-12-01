package com.elingo.progress.service;

import com.elingo.gamification.entity.XpEvent;
import com.elingo.gamification.entity.XpSource;
import com.elingo.gamification.repository.XpEventRepository;
import com.elingo.learning.flashcard.repository.UserCardStateRepository;
import com.elingo.learning.lesson.mapper.LessonProgressMapper;
import com.elingo.learning.lesson.repository.SegmentWordAccuracyRepository;
import com.elingo.learning.lesson.repository.UserLessonProgressRepository;
import com.elingo.learning.lesson.repository.UserSegmentProgressRepository;
import com.elingo.progress.config.ProgressProperties;
import com.elingo.progress.dto.response.DailyStudyProgressResponse;
import com.elingo.progress.dto.response.ProgressOverviewResponse;
import com.elingo.progress.dto.response.SkillProgressResponse;
import com.elingo.progress.service.impl.ProgressServiceImpl;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

@Tag("unit")
@ExtendWith(MockitoExtension.class)
class ProgressServiceTest {

    @Mock
    private ProgressProperties progressProperties;
    @Mock
    private UserCardStateRepository userCardStateRepository;
    @Mock
    private UserLessonProgressRepository userLessonProgressRepository;
    @Mock
    private UserSegmentProgressRepository userSegmentProgressRepository;
    @Mock
    private XpEventRepository xpEventRepository;

    @InjectMocks
    private ProgressServiceImpl progressService;

    private static final Long USER_ID = 1L;

    @Nested
    @DisplayName("getProgressOverview")
    class GetProgressOverviewTests {

        @Test
        @DisplayName("Get progress overview successfully when user has learning data")
        void getProgressOverview_Success() {
            UserSegmentProgressRepository.SegmentProgressStats segmentStats =
                    mock(UserSegmentProgressRepository.SegmentProgressStats.class);
            when(segmentStats.getCompletedSegments()).thenReturn(12L);
            when(segmentStats.getEstimatedStudyMs()).thenReturn(900_000L);

            when(userCardStateRepository.countLearnedCardsByUserId(USER_ID)).thenReturn(45L);
            when(userSegmentProgressRepository.getSegmentProgressStats(USER_ID)).thenReturn(segmentStats);

            ProgressOverviewResponse result = progressService.getProgressOverview(USER_ID);

            assertThat(result.totalLearnedCards()).isEqualTo(45L);
            assertThat(result.totalCompletedSegments()).isEqualTo(12L);
            assertThat(result.totalStudyMinutes()).isEqualTo(15L);
        }

        @Test
        @DisplayName("Get progress overview successfully: returns zeros when user has no progress")
        void getProgressOverview_Success_NoProgress() {
            when(userCardStateRepository.countLearnedCardsByUserId(USER_ID)).thenReturn(0L);
            when(userSegmentProgressRepository.getSegmentProgressStats(USER_ID)).thenReturn(null);

            ProgressOverviewResponse result = progressService.getProgressOverview(USER_ID);

            assertThat(result.totalLearnedCards()).isZero();
            assertThat(result.totalCompletedSegments()).isZero();
            assertThat(result.totalStudyMinutes()).isZero();
        }
    }

    @Nested
    @DisplayName("getSkillProgress")
    class GetSkillProgressTests {

        @Test
        @DisplayName("Get skill progress successfully across flashcard, dictation, and shadowing")
        void getSkillProgress_Success() {
            UserCardStateRepository.FlashcardProgressStats cardStats =
                    mock(UserCardStateRepository.FlashcardProgressStats.class);
            when(cardStats.getMasteredCards()).thenReturn(20L);
            when(cardStats.getDueCards()).thenReturn(8L);
            when(cardStats.getStarredCards()).thenReturn(5L);

            UserLessonProgressRepository.LessonProgressStats lessonStats =
                    mock(UserLessonProgressRepository.LessonProgressStats.class);
            when(lessonStats.getCompletedDictationLessons()).thenReturn(3L);
            when(lessonStats.getInProgressDictationLessons()).thenReturn(2L);
            when(lessonStats.getCompletedShadowingLessons()).thenReturn(2L);
            when(lessonStats.getInProgressShadowingLessons()).thenReturn(1L);

            UserSegmentProgressRepository.SegmentProgressStats segmentStats =
                    mock(UserSegmentProgressRepository.SegmentProgressStats.class);
            when(segmentStats.getCompletedDictationSegments()).thenReturn(10L);
            when(segmentStats.getCompletedShadowingSegments()).thenReturn(8L);
            when(segmentStats.getDictationTotalAttempts()).thenReturn(18L);
            when(segmentStats.getShadowingTotalAttempts()).thenReturn(12L);
            when(segmentStats.getAverageDictationScore()).thenReturn(84.5);
            when(segmentStats.getAverageShadowingScore()).thenReturn(79.126);
            when(segmentStats.getDictationEstimatedStudyMs()).thenReturn(720_000L);
            when(segmentStats.getShadowingEstimatedStudyMs()).thenReturn(480_000L);

            when(userCardStateRepository.getFlashcardProgressStats(eq(USER_ID), any(LocalDateTime.class)))
                    .thenReturn(cardStats);
            when(userLessonProgressRepository.getLessonProgressStats(USER_ID)).thenReturn(lessonStats);
            when(userSegmentProgressRepository.getSegmentProgressStats(USER_ID)).thenReturn(segmentStats);

            SkillProgressResponse result = progressService.getSkillProgress(USER_ID);

            assertThat(result.flashcard().masteredCards()).isEqualTo(20L);
            assertThat(result.flashcard().dueCards()).isEqualTo(8L);
            assertThat(result.flashcard().starredCards()).isEqualTo(5L);

            assertThat(result.dictation().completedLessons()).isEqualTo(3L);
            assertThat(result.dictation().inProgressLessons()).isEqualTo(2L);
            assertThat(result.dictation().completedSegments()).isEqualTo(10L);
            assertThat(result.dictation().averageScore()).isEqualTo(84.5);
            assertThat(result.dictation().totalAttempts()).isEqualTo(18L);
            assertThat(result.dictation().totalStudyMinutes()).isEqualTo(12L);

            assertThat(result.shadowing().completedLessons()).isEqualTo(2L);
            assertThat(result.shadowing().inProgressLessons()).isEqualTo(1L);
            assertThat(result.shadowing().completedSegments()).isEqualTo(8L);
            assertThat(result.shadowing().averageScore()).isEqualTo(79.13);
            assertThat(result.shadowing().totalAttempts()).isEqualTo(12L);
            assertThat(result.shadowing().totalStudyMinutes()).isEqualTo(8L);
        }
    }

    @Nested
    @DisplayName("getDailyStudyProgress")
    class GetDailyStudyProgressTests {

        @Test
        @DisplayName("Get daily study progress successfully: returns continuous series and ignores ADMIN_ADJUST events")
        void getDailyStudyProgress_Success() {
            LocalDate today = LocalDate.now();
            LocalDate yesterday = today.minusDays(1);

            XpEvent flashcardEvent = XpEvent.builder()
                    .source(XpSource.FLASHCARD_REVIEW)
                    .amount(10)
                    .createdAt(today.atTime(9, 0))
                    .build();
            XpEvent dictationEvent = XpEvent.builder()
                    .source(XpSource.SEGMENT_DICTATION)
                    .amount(15)
                    .createdAt(today.atTime(10, 0))
                    .build();
            XpEvent shadowingEvent = XpEvent.builder()
                    .source(XpSource.SEGMENT_SHADOWING)
                    .amount(20)
                    .createdAt(yesterday.atTime(14, 0))
                    .build();
            XpEvent adminEvent = XpEvent.builder()
                    .source(XpSource.ADMIN_ADJUST)
                    .amount(100)
                    .createdAt(today.atTime(11, 0))
                    .build();

            when(progressProperties.maxDailyProgressDays()).thenReturn(90);
            when(xpEventRepository.findAllByUserIdAndCreatedAtGreaterThanEqualAndCreatedAtLessThanOrderByCreatedAtAsc(
                    eq(USER_ID), any(LocalDateTime.class), any(LocalDateTime.class)))
                    .thenReturn(List.of(shadowingEvent, flashcardEvent, dictationEvent, adminEvent));

            List<DailyStudyProgressResponse> result = progressService.getDailyStudyProgress(USER_ID, 3);

            assertThat(result).hasSize(3);
            DailyStudyProgressResponse day1 = result.get(0);
            DailyStudyProgressResponse day2 = result.get(1);
            DailyStudyProgressResponse day3 = result.get(2);

            assertThat(day1.date()).isEqualTo(today.minusDays(2));
            assertThat(day1.totalActivities()).isZero();
            assertThat(day1.xpEarned()).isZero();

            assertThat(day2.date()).isEqualTo(yesterday);
            assertThat(day2.shadowingCount()).isEqualTo(1L);
            assertThat(day2.totalActivities()).isEqualTo(1L);
            assertThat(day2.xpEarned()).isEqualTo(20L);

            assertThat(day3.date()).isEqualTo(today);
            assertThat(day3.flashcardCount()).isEqualTo(1L);
            assertThat(day3.dictationCount()).isEqualTo(1L);
            assertThat(day3.totalActivities()).isEqualTo(2L);
            assertThat(day3.xpEarned()).isEqualTo(25L);
        }
    }
}
