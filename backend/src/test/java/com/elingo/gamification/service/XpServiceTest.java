package com.elingo.gamification.service;

import com.elingo.common.dto.PageResponse;
import com.elingo.common.event.LevelUpEvent;
import com.elingo.common.exception.AppError;
import com.elingo.common.exception.AppException;
import com.elingo.gamification.catalog.LevelCatalog;
import com.elingo.gamification.dto.response.AdminUserGamificationProfileResponse;
import com.elingo.gamification.dto.response.AdminXpAdjustmentResponse;
import com.elingo.gamification.dto.response.AdminXpEventResponse;
import com.elingo.gamification.dto.response.UserBadgeEarnedResponse;
import com.elingo.gamification.entity.BadgeConditionType;
import com.elingo.gamification.entity.LearningStreak;
import com.elingo.gamification.entity.Level;
import com.elingo.gamification.entity.UserXp;
import com.elingo.gamification.entity.XpEvent;
import com.elingo.gamification.entity.XpSource;
import com.elingo.gamification.mapper.XpEventMapper;
import com.elingo.gamification.repository.LearningStreakRepository;
import com.elingo.gamification.repository.LevelRepository;
import com.elingo.gamification.repository.UserXpRepository;
import com.elingo.gamification.repository.XpEventRepository;
import com.elingo.gamification.service.impl.XpServiceImpl;
import com.elingo.user.entity.User;
import com.elingo.user.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@Tag("unit")
class XpServiceTest {

    @Mock
    private UserXpRepository userXpRepository;

    @Mock
    private XpEventRepository xpEventRepository;

    @Mock
    private ApplicationEventPublisher publisher;

    @Mock
    private UserRepository userRepository;

    @Mock
    private LevelCatalog levelCatalog;

    @Mock
    private LeaderboardService leaderboardService;

    @Mock
    private BadgeAwardService badgeAwardService;

    @Mock
    private LevelRepository levelRepository;

    @Mock
    private LearningStreakRepository learningStreakRepository;

    @Mock
    private BadgeService badgeService;

    @Mock
    private XpEventMapper xpEventMapper;

    @InjectMocks
    private XpServiceImpl xpService;

    private static final Long USER_ID = 1L;
    private static final Long ADMIN_ID = 99L;
    private static final Long REF_ID = 100L;
    private static final int AMOUNT = 50;

    private User testUser;

    @BeforeEach
    void setUp() {
        ReflectionTestUtils.setField(xpService, "userXpRepository", userXpRepository);
        ReflectionTestUtils.setField(xpService, "xpEventRepository", xpEventRepository);
        ReflectionTestUtils.setField(xpService, "publisher", publisher);
        ReflectionTestUtils.setField(xpService, "userRepository", userRepository);
        ReflectionTestUtils.setField(xpService, "levelCatalog", levelCatalog);
        ReflectionTestUtils.setField(xpService, "leaderboardService", leaderboardService);
        ReflectionTestUtils.setField(xpService, "badgeAwardService", badgeAwardService);
        ReflectionTestUtils.setField(xpService, "levelRepository", levelRepository);
        ReflectionTestUtils.setField(xpService, "learningStreakRepository", learningStreakRepository);
        ReflectionTestUtils.setField(xpService, "badgeService", badgeService);
        ReflectionTestUtils.setField(xpService, "xpEventMapper", xpEventMapper);

        testUser = User.builder()
                .id(USER_ID)
                .username("testuser")
                .email("test@example.com")
                .build();
    }

    @Nested
    @DisplayName("addXp")
    class AddXpTests {

        @Test
        @DisplayName("Add experience points successfully with level increase")
        void addXp_Success_WithLevelUp() {
            when(userRepository.findById(USER_ID)).thenReturn(Optional.of(testUser));
            when(userXpRepository.findTotalXp(USER_ID)).thenReturn(120);
            when(levelCatalog.levelFor(120)).thenReturn(2);
            when(userXpRepository.raiseLevel(USER_ID, 2)).thenReturn(1);

            xpService.addXp(USER_ID, AMOUNT, XpSource.SEGMENT_DICTATION, REF_ID);

            verify(userXpRepository).upsertAddXp(USER_ID, AMOUNT);

            ArgumentCaptor<XpEvent> eventCaptor = ArgumentCaptor.forClass(XpEvent.class);
            verify(xpEventRepository).save(eventCaptor.capture());
            XpEvent savedEvent = eventCaptor.getValue();
            assertThat(savedEvent.getUser()).isEqualTo(testUser);
            assertThat(savedEvent.getSource()).isEqualTo(XpSource.SEGMENT_DICTATION);
            assertThat(savedEvent.getRefId()).isEqualTo(REF_ID);
            assertThat(savedEvent.getAmount()).isEqualTo(AMOUNT);

            verify(levelCatalog).levelFor(120);
            verify(userXpRepository).raiseLevel(USER_ID, 2);
            verify(leaderboardService).recordXpForLeaderboard(USER_ID, AMOUNT);
            verify(badgeAwardService).evaluateAndAward(USER_ID, BadgeConditionType.TOTAL_XP);
            verify(badgeAwardService).evaluateAndAward(USER_ID, BadgeConditionType.SEGMENT_COMPLETED);

            ArgumentCaptor<LevelUpEvent> levelUpCaptor = ArgumentCaptor.forClass(LevelUpEvent.class);
            verify(publisher).publishEvent(levelUpCaptor.capture());
            LevelUpEvent levelUpEvent = levelUpCaptor.getValue();
            assertThat(levelUpEvent.userId()).isEqualTo(USER_ID);
            assertThat(levelUpEvent.newLevel()).isEqualTo(2);
        }

        @Test
        @DisplayName("Add experience points successfully without level increase")
        void addXp_Success_WithoutLevelUp() {
            when(userRepository.findById(USER_ID)).thenReturn(Optional.of(testUser));
            when(userXpRepository.findTotalXp(USER_ID)).thenReturn(45);
            when(levelCatalog.levelFor(45)).thenReturn(1);
            when(userXpRepository.raiseLevel(USER_ID, 1)).thenReturn(0);

            xpService.addXp(USER_ID, AMOUNT, XpSource.FLASHCARD_REVIEW, REF_ID);

            verify(userXpRepository).upsertAddXp(USER_ID, AMOUNT);
            verify(xpEventRepository).save(any(XpEvent.class));
            verify(userXpRepository).raiseLevel(USER_ID, 1);
            verify(leaderboardService).recordXpForLeaderboard(USER_ID, AMOUNT);
            verify(badgeAwardService).evaluateAndAward(USER_ID, BadgeConditionType.TOTAL_XP);
            verify(badgeAwardService).evaluateAndAward(USER_ID, BadgeConditionType.WORDS_LEARNED);
            verify(publisher, never()).publishEvent(any(LevelUpEvent.class));
        }

        @Test
        @DisplayName("Add experience points successfully with battle win source")
        void addXp_Success_WithBattleWin() {
            when(userRepository.findById(USER_ID)).thenReturn(Optional.of(testUser));
            when(userXpRepository.findTotalXp(USER_ID)).thenReturn(50);
            when(levelCatalog.levelFor(50)).thenReturn(1);
            when(userXpRepository.raiseLevel(USER_ID, 1)).thenReturn(0);

            xpService.addXp(USER_ID, 30, XpSource.BATTLE_WIN, 100L);

            verify(leaderboardService).recordXpForLeaderboard(USER_ID, 30);
            verify(badgeAwardService).evaluateAndAward(USER_ID, BadgeConditionType.TOTAL_XP);
            verify(badgeAwardService).evaluateAndAward(USER_ID, BadgeConditionType.BATTLE_WINS);
        }

        @Test
        @DisplayName("Add experience points failed when user not found")
        void addXp_Fail_UserNotFound() {
            when(userRepository.findById(USER_ID)).thenReturn(Optional.empty());

            assertThatThrownBy(() -> xpService.addXp(USER_ID, AMOUNT, XpSource.BATTLE_WIN, REF_ID))
                    .isInstanceOf(AppException.class)
                    .satisfies(ex -> assertThat(((AppException) ex).getAppError()).isEqualTo(AppError.USER_NOT_FOUND));

            verify(userXpRepository, never()).upsertAddXp(anyLong(), anyInt());
            verify(xpEventRepository, never()).save(any(XpEvent.class));
        }

        @Test
        @DisplayName("Add experience points with zero amount successfully")
        void addXp_Success_ZeroAmount() {
            when(userRepository.findById(USER_ID)).thenReturn(Optional.of(testUser));
            when(userXpRepository.findTotalXp(USER_ID)).thenReturn(10);
            when(levelCatalog.levelFor(10)).thenReturn(1);
            when(userXpRepository.raiseLevel(USER_ID, 1)).thenReturn(0);

            xpService.addXp(USER_ID, 0, XpSource.SEGMENT_SHADOWING, null);

            verify(userXpRepository).upsertAddXp(USER_ID, 0);
            verify(xpEventRepository).save(any(XpEvent.class));
            verify(leaderboardService).recordXpForLeaderboard(USER_ID, 0);
            verify(badgeAwardService).evaluateAndAward(USER_ID, BadgeConditionType.TOTAL_XP);
            verify(badgeAwardService).evaluateAndAward(USER_ID, BadgeConditionType.SEGMENT_COMPLETED);
        }
    }

    @Nested
    @DisplayName("adjustXpByAdmin")
    class AdjustXpByAdminTests {

        @Test
        @DisplayName("should throw INVALID_XP_AMOUNT when amount is zero")
        void shouldThrowInvalidXpAmount_whenAmountIsZero() {
            assertThatThrownBy(() -> xpService.adjustXpByAdmin(USER_ID, 0, ADMIN_ID))
                    .isInstanceOf(AppException.class)
                    .satisfies(ex -> assertThat(((AppException) ex).getAppError()).isEqualTo(AppError.INVALID_XP_AMOUNT));

            verify(userRepository, never()).findById(anyLong());
            verify(xpEventRepository, never()).save(any());
        }

        @Test
        @DisplayName("should throw USER_NOT_FOUND when user does not exist")
        void shouldThrowUserNotFound_whenUserDoesNotExist() {
            when(userRepository.findById(USER_ID)).thenReturn(Optional.empty());

            assertThatThrownBy(() -> xpService.adjustXpByAdmin(USER_ID, 50, ADMIN_ID))
                    .isInstanceOf(AppException.class)
                    .satisfies(ex -> assertThat(((AppException) ex).getAppError()).isEqualTo(AppError.USER_NOT_FOUND));

            verify(userXpRepository, never()).insertIgnore(anyLong());
            verify(xpEventRepository, never()).save(any());
        }

        @Test
        @DisplayName("should throw USER_XP_NOT_FOUND when userXp record is missing after insertIgnore")
        void shouldThrowUserXpNotFound_whenUserXpRecordMissing() {
            when(userRepository.findById(USER_ID)).thenReturn(Optional.of(testUser));
            when(userXpRepository.findByIdWithLevelForUpdate(USER_ID)).thenReturn(Optional.empty());

            assertThatThrownBy(() -> xpService.adjustXpByAdmin(USER_ID, 50, ADMIN_ID))
                    .isInstanceOf(AppException.class)
                    .satisfies(ex -> assertThat(((AppException) ex).getAppError()).isEqualTo(AppError.USER_XP_NOT_FOUND));

            verify(userXpRepository).insertIgnore(USER_ID);
            verify(xpEventRepository, never()).save(any());
        }

        @Test
        @DisplayName("should throw INSUFFICIENT_XP when deduction exceeds current total XP")
        void shouldThrowInsufficientXp_whenDeductionExceedsTotalXp() {
            Level level1 = Level.builder().levelNo((short) 1).requiredXp(0).build();
            UserXp userXp = UserXp.builder().userId(USER_ID).totalXp(40).level(level1).build();
            when(userRepository.findById(USER_ID)).thenReturn(Optional.of(testUser));
            when(userXpRepository.findByIdWithLevelForUpdate(USER_ID)).thenReturn(Optional.of(userXp));

            assertThatThrownBy(() -> xpService.adjustXpByAdmin(USER_ID, -50, ADMIN_ID))
                    .isInstanceOf(AppException.class)
                    .satisfies(ex -> assertThat(((AppException) ex).getAppError()).isEqualTo(AppError.INSUFFICIENT_XP));

            verify(xpEventRepository, never()).save(any());
            verifyNoInteractions(leaderboardService);
        }

        @Test
        @DisplayName("should add XP, level up, evaluate badge and publish event when positive adjustment crosses threshold")
        void shouldAddXpAndLevelUp_whenPositiveAdjustmentCrossesThreshold() {
            Level level1 = Level.builder().levelNo((short) 1).requiredXp(0).build();
            Level level2 = Level.builder().levelNo((short) 2).requiredXp(100).build();
            UserXp userXp = UserXp.builder().userId(USER_ID).totalXp(80).level(level1).build();

            when(userRepository.findById(USER_ID)).thenReturn(Optional.of(testUser));
            when(userXpRepository.findByIdWithLevelForUpdate(USER_ID)).thenReturn(Optional.of(userXp));
            when(levelCatalog.levelFor(130)).thenReturn(2);
            when(levelRepository.getReferenceById((short) 2)).thenReturn(level2);

            AdminXpAdjustmentResponse result = xpService.adjustXpByAdmin(USER_ID, 50, ADMIN_ID);

            assertThat(result.userId()).isEqualTo(USER_ID);
            assertThat(result.previousXp()).isEqualTo(80);
            assertThat(result.adjustedAmount()).isEqualTo(50);
            assertThat(result.totalXp()).isEqualTo(130);
            assertThat(result.previousLevel()).isEqualTo(1);
            assertThat(result.currentLevel()).isEqualTo(2);
            assertThat(userXp.getTotalXp()).isEqualTo(130);
            assertThat(userXp.getLevel()).isEqualTo(level2);
            assertThat(userXp.getLastXpAt()).isNotNull();

            ArgumentCaptor<XpEvent> eventCaptor = ArgumentCaptor.forClass(XpEvent.class);
            verify(xpEventRepository).save(eventCaptor.capture());
            assertThat(eventCaptor.getValue().getSource()).isEqualTo(XpSource.ADMIN_ADJUST);
            assertThat(eventCaptor.getValue().getRefId()).isEqualTo(ADMIN_ID);
            assertThat(eventCaptor.getValue().getAmount()).isEqualTo(50);

            verify(badgeAwardService).evaluateAndAward(USER_ID, BadgeConditionType.TOTAL_XP);
            verify(publisher).publishEvent(any(LevelUpEvent.class));
            verifyNoInteractions(leaderboardService);
        }

        @Test
        @DisplayName("should add XP without level up when threshold is not crossed")
        void shouldAddXpWithoutLevelUp_whenThresholdNotCrossed() {
            Level level1 = Level.builder().levelNo((short) 1).requiredXp(0).build();
            UserXp userXp = UserXp.builder().userId(USER_ID).totalXp(20).level(level1).build();

            when(userRepository.findById(USER_ID)).thenReturn(Optional.of(testUser));
            when(userXpRepository.findByIdWithLevelForUpdate(USER_ID)).thenReturn(Optional.of(userXp));
            when(levelCatalog.levelFor(50)).thenReturn(1);

            AdminXpAdjustmentResponse result = xpService.adjustXpByAdmin(USER_ID, 30, ADMIN_ID);

            assertThat(result.previousLevel()).isEqualTo(1);
            assertThat(result.currentLevel()).isEqualTo(1);
            verify(levelRepository, never()).getReferenceById(any());
            verify(badgeAwardService).evaluateAndAward(USER_ID, BadgeConditionType.TOTAL_XP);
            verify(publisher, never()).publishEvent(any());
        }

        @Test
        @DisplayName("should deduct XP and level down when total XP drops below current level threshold")
        void shouldDeductXpAndLevelDown_whenTotalXpDropsBelowLevel() {
            Level level2 = Level.builder().levelNo((short) 2).requiredXp(100).build();
            Level level1 = Level.builder().levelNo((short) 1).requiredXp(0).build();
            UserXp userXp = UserXp.builder().userId(USER_ID).totalXp(120).level(level2).build();

            when(userRepository.findById(USER_ID)).thenReturn(Optional.of(testUser));
            when(userXpRepository.findByIdWithLevelForUpdate(USER_ID)).thenReturn(Optional.of(userXp));
            when(levelCatalog.levelFor(70)).thenReturn(1);
            when(levelRepository.getReferenceById((short) 1)).thenReturn(level1);

            AdminXpAdjustmentResponse result = xpService.adjustXpByAdmin(USER_ID, -50, ADMIN_ID);

            assertThat(result.previousXp()).isEqualTo(120);
            assertThat(result.totalXp()).isEqualTo(70);
            assertThat(result.previousLevel()).isEqualTo(2);
            assertThat(result.currentLevel()).isEqualTo(1);
            assertThat(userXp.getLevel()).isEqualTo(level1);

            verify(xpEventRepository).save(any(XpEvent.class));
            verify(badgeAwardService, never()).evaluateAndAward(anyLong(), any());
            verify(publisher, never()).publishEvent(any());
            verifyNoInteractions(leaderboardService);
        }

        @Test
        @DisplayName("should allow deducting XP down to zero exactly")
        void shouldAllowDeductingXpToZeroExactly() {
            Level level1 = Level.builder().levelNo((short) 1).requiredXp(0).build();
            UserXp userXp = UserXp.builder().userId(USER_ID).totalXp(50).level(level1).build();

            when(userRepository.findById(USER_ID)).thenReturn(Optional.of(testUser));
            when(userXpRepository.findByIdWithLevelForUpdate(USER_ID)).thenReturn(Optional.of(userXp));
            when(levelCatalog.levelFor(0)).thenReturn(1);

            AdminXpAdjustmentResponse result = xpService.adjustXpByAdmin(USER_ID, -50, ADMIN_ID);

            assertThat(result.totalXp()).isZero();
            assertThat(result.currentLevel()).isEqualTo(1);
            verify(xpEventRepository).save(any(XpEvent.class));
        }
    }

    @Nested
    @DisplayName("getUserGamificationProfileForAdmin")
    class GetUserGamificationProfileForAdminTests {

        @Test
        @DisplayName("should throw USER_NOT_FOUND when user does not exist")
        void shouldThrowUserNotFound_whenUserDoesNotExist() {
            when(userRepository.existsById(USER_ID)).thenReturn(false);

            assertThatThrownBy(() -> xpService.getUserGamificationProfileForAdmin(USER_ID))
                    .isInstanceOf(AppException.class)
                    .satisfies(ex -> assertThat(((AppException) ex).getAppError()).isEqualTo(AppError.USER_NOT_FOUND));

            verifyNoInteractions(userXpRepository, learningStreakRepository, badgeService);
        }

        @Test
        @DisplayName("should return full gamification profile when userXp, streak and badges exist")
        void shouldReturnFullProfile_whenDataExists() {
            Level level2 = Level.builder().levelNo((short) 2).title("Explorer").build();
            LocalDateTime lastXpAt = LocalDateTime.now().minusHours(2);
            LocalDate lastActive = LocalDate.now();
            UserXp userXp = UserXp.builder().userId(USER_ID).totalXp(250).level(level2).lastXpAt(lastXpAt).build();
            LearningStreak streak = LearningStreak.builder()
                    .userId(USER_ID)
                    .currentStreak(5)
                    .longestStreak(12)
                    .lastActiveDate(lastActive)
                    .build();
            List<UserBadgeEarnedResponse> badges = List.of(
                    new UserBadgeEarnedResponse(
                            1L, "streak-5", "5-Day Streak", "desc", "icon.png",
                            BadgeConditionType.STREAK_DAYS, 5, lastXpAt
                    )
            );

            when(userRepository.existsById(USER_ID)).thenReturn(true);
            when(userXpRepository.findByIdWithLevel(USER_ID)).thenReturn(Optional.of(userXp));
            when(levelCatalog.getTitleForLevel(2)).thenReturn("Explorer");
            when(learningStreakRepository.findById(USER_ID)).thenReturn(Optional.of(streak));
            when(badgeService.getUserBadges(USER_ID)).thenReturn(badges);

            AdminUserGamificationProfileResponse result = xpService.getUserGamificationProfileForAdmin(USER_ID);

            assertThat(result.userId()).isEqualTo(USER_ID);
            assertThat(result.totalXp()).isEqualTo(250);
            assertThat(result.levelNo()).isEqualTo(2);
            assertThat(result.levelTitle()).isEqualTo("Explorer");
            assertThat(result.lastXpAt()).isEqualTo(lastXpAt);
            assertThat(result.currentStreak()).isEqualTo(5);
            assertThat(result.longestStreak()).isEqualTo(12);
            assertThat(result.lastActiveDate()).isEqualTo(lastActive);
            assertThat(result.earnedBadgesCount()).isEqualTo(1);
            assertThat(result.earnedBadges()).hasSize(1);
        }

        @Test
        @DisplayName("should return default XP and streak values when user has no records yet")
        void shouldReturnDefaults_whenUserHasNoXpOrStreakRecords() {
            when(userRepository.existsById(USER_ID)).thenReturn(true);
            when(userXpRepository.findByIdWithLevel(USER_ID)).thenReturn(Optional.empty());
            when(levelCatalog.getTitleForLevel(1)).thenReturn("Beginner");
            when(learningStreakRepository.findById(USER_ID)).thenReturn(Optional.empty());
            when(badgeService.getUserBadges(USER_ID)).thenReturn(List.of());

            AdminUserGamificationProfileResponse result = xpService.getUserGamificationProfileForAdmin(USER_ID);

            assertThat(result.totalXp()).isZero();
            assertThat(result.levelNo()).isEqualTo(1);
            assertThat(result.levelTitle()).isEqualTo("Beginner");
            assertThat(result.lastXpAt()).isNull();
            assertThat(result.currentStreak()).isZero();
            assertThat(result.longestStreak()).isZero();
            assertThat(result.lastActiveDate()).isNull();
            assertThat(result.earnedBadgesCount()).isZero();
            assertThat(result.earnedBadges()).isEmpty();
        }
    }

    @Nested
    @DisplayName("getUserXpEventsForAdmin")
    class GetUserXpEventsForAdminTests {

        @Test
        @DisplayName("should throw USER_NOT_FOUND when user does not exist")
        void shouldThrowUserNotFound_whenUserDoesNotExist() {
            Pageable pageable = PageRequest.of(0, 20);
            when(userRepository.existsById(USER_ID)).thenReturn(false);

            assertThatThrownBy(() -> xpService.getUserXpEventsForAdmin(USER_ID, null, null, null, pageable))
                    .isInstanceOf(AppException.class)
                    .satisfies(ex -> assertThat(((AppException) ex).getAppError()).isEqualTo(AppError.USER_NOT_FOUND));

            verifyNoInteractions(xpEventRepository, xpEventMapper);
        }

        @Test
        @DisplayName("should return mapped paginated XP events when filters are provided")
        void shouldReturnPagedXpEvents_whenFiltersProvided() {
            Pageable pageable = PageRequest.of(0, 20);
            LocalDateTime from = LocalDateTime.now().minusDays(7);
            LocalDateTime to = LocalDateTime.now();
            XpEvent event = XpEvent.builder()
                    .id(10L)
                    .user(testUser)
                    .source(XpSource.ADMIN_ADJUST)
                    .refId(ADMIN_ID)
                    .amount(-25)
                    .build();
            AdminXpEventResponse mapped = new AdminXpEventResponse(
                    10L, USER_ID, XpSource.ADMIN_ADJUST, ADMIN_ID, -25, to
            );
            Page<XpEvent> entityPage = new PageImpl<>(List.of(event), pageable, 1);

            when(userRepository.existsById(USER_ID)).thenReturn(true);
            when(xpEventRepository.findByUserIdWithFilters(USER_ID, XpSource.ADMIN_ADJUST, from, to, pageable))
                    .thenReturn(entityPage);
            when(xpEventMapper.toAdminResponse(event)).thenReturn(mapped);

            PageResponse<AdminXpEventResponse> result = xpService.getUserXpEventsForAdmin(
                    USER_ID, XpSource.ADMIN_ADJUST, from, to, pageable
            );

            assertThat(result.content()).hasSize(1);
            assertThat(result.content().getFirst().amount()).isEqualTo(-25);
            assertThat(result.totalElements()).isEqualTo(1);
        }

        @Test
        @DisplayName("should return empty page when user has no XP events")
        void shouldReturnEmptyPage_whenNoXpEventsFound() {
            Pageable pageable = PageRequest.of(0, 20);
            when(userRepository.existsById(USER_ID)).thenReturn(true);
            when(xpEventRepository.findByUserIdWithFilters(USER_ID, null, null, null, pageable))
                    .thenReturn(Page.empty(pageable));

            PageResponse<AdminXpEventResponse> result = xpService.getUserXpEventsForAdmin(
                    USER_ID, null, null, null, pageable
            );

            assertThat(result.content()).isEmpty();
            assertThat(result.totalElements()).isZero();
            verifyNoInteractions(xpEventMapper);
        }
    }
}
