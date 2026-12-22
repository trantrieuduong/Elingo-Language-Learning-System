package com.elingo.gamification.service.impl;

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
import com.elingo.gamification.entity.UserXp;
import com.elingo.gamification.entity.XpEvent;
import com.elingo.gamification.entity.XpSource;
import com.elingo.gamification.mapper.XpEventMapper;
import com.elingo.gamification.repository.LearningStreakRepository;
import com.elingo.gamification.repository.LevelRepository;
import com.elingo.gamification.repository.UserXpRepository;
import com.elingo.gamification.repository.XpEventRepository;
import com.elingo.gamification.service.BadgeAwardService;
import com.elingo.gamification.service.BadgeService;
import com.elingo.gamification.service.LeaderboardService;
import com.elingo.gamification.service.XpService;
import com.elingo.user.entity.User;
import com.elingo.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j(topic = "XP-SERVICE")
public class XpServiceImpl implements XpService {

    private final UserXpRepository userXpRepository;
    private final XpEventRepository xpEventRepository;
    private final LevelRepository levelRepository;
    private final LearningStreakRepository learningStreakRepository;
    private final ApplicationEventPublisher publisher;
    private final UserRepository userRepository;
    private final LevelCatalog levelCatalog;
    private final LeaderboardService leaderboardService;
    private final BadgeAwardService badgeAwardService;
    private final BadgeService badgeService;
    private final XpEventMapper xpEventMapper;

    @Override
    @Transactional
    public void addXp(long userId, int amount, XpSource source, Long refId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new AppException(AppError.USER_NOT_FOUND));

        userXpRepository.upsertAddXp(userId, amount); // tự tạo dòng lần đầu
        xpEventRepository.save(XpEvent.builder()
                .user(user)
                .source(source)
                .refId(refId)
                .amount(amount)
                .build());

        log.info("Xp added amount={} source={} refId={}", amount, source, refId);

        leaderboardService.recordXpForLeaderboard(userId, amount);
        badgeAwardService.evaluateAndAward(userId, BadgeConditionType.TOTAL_XP);
        evaluateSourceSpecificBadges(userId, source);

        int level = levelCatalog.levelFor(userXpRepository.findTotalXp(userId));
        if (userXpRepository.raiseLevel(userId, level) == 1) {
            log.info("Level upgraded newLevel={}", level);
            publisher.publishEvent(new LevelUpEvent(userId, level, LocalDateTime.now()));
        }
    }

    @Override
    @Transactional
    public AdminXpAdjustmentResponse adjustXpByAdmin(long userId, int amount, long adminId) {
        if (amount == 0) {
            throw new AppException(AppError.INVALID_XP_AMOUNT);
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new AppException(AppError.USER_NOT_FOUND));

        userXpRepository.insertIgnore(userId);
        UserXp userXp = userXpRepository.findByIdWithLevelForUpdate(userId)
                .orElseThrow(() -> new AppException(AppError.USER_XP_NOT_FOUND));

        int previousXp = userXp.getTotalXp();
        int previousLevel = userXp.getLevel().getLevelNo();
        int newTotalXp = previousXp + amount;

        if (newTotalXp < 0) {
            throw new AppException(AppError.INSUFFICIENT_XP);
        }

        int newLevel = levelCatalog.levelFor(newTotalXp);
        userXp.setTotalXp(newTotalXp);
        userXp.setLastXpAt(LocalDateTime.now());
        if (newLevel != previousLevel) {
            userXp.setLevel(levelRepository.getReferenceById((short) newLevel));
        }

        xpEventRepository.save(XpEvent.builder()
                .user(user)
                .source(XpSource.ADMIN_ADJUST)
                .refId(adminId)
                .amount(amount)
                .build());

        log.info("Xp adjusted by admin targetUserId={} amount={} newTotalXp={} newLevel={}",
                userId, amount, newTotalXp, newLevel);

        if (amount > 0) {
            badgeAwardService.evaluateAndAward(userId, BadgeConditionType.TOTAL_XP);
        }
        if (newLevel > previousLevel) {
            publisher.publishEvent(new LevelUpEvent(userId, newLevel, LocalDateTime.now()));
        }

        return new AdminXpAdjustmentResponse(
                userId,
                previousXp,
                amount,
                newTotalXp,
                previousLevel,
                newLevel
        );
    }

    @Override
    @Transactional(readOnly = true)
    public AdminUserGamificationProfileResponse getUserGamificationProfileForAdmin(long userId) {
        if (!userRepository.existsById(userId)) {
            throw new AppException(AppError.USER_NOT_FOUND);
        }

        UserXp userXp = userXpRepository.findByIdWithLevel(userId).orElse(null);
        int totalXp = userXp != null ? userXp.getTotalXp() : 0;
        int levelNo = userXp != null ? userXp.getLevel().getLevelNo() : 1;
        String levelTitle = levelCatalog.getTitleForLevel(levelNo);
        LocalDateTime lastXpAt = userXp != null ? userXp.getLastXpAt() : null;

        LearningStreak streak = learningStreakRepository.findById(userId).orElse(null);
        int currentStreak = streak != null ? streak.getCurrentStreak() : 0;
        int longestStreak = streak != null ? streak.getLongestStreak() : 0;

        List<UserBadgeEarnedResponse> earnedBadges = badgeService.getUserBadges(userId);

        return new AdminUserGamificationProfileResponse(
                userId,
                totalXp,
                levelNo,
                levelTitle,
                lastXpAt,
                currentStreak,
                longestStreak,
                streak != null ? streak.getLastActiveDate() : null,
                earnedBadges.size(),
                earnedBadges
        );
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponse<AdminXpEventResponse> getUserXpEventsForAdmin(
            long userId,
            XpSource source,
            LocalDateTime from,
            LocalDateTime to,
            Pageable pageable
    ) {
        if (!userRepository.existsById(userId)) {
            throw new AppException(AppError.USER_NOT_FOUND);
        }

        Page<AdminXpEventResponse> page = xpEventRepository
                .findByUserIdWithFilters(userId, source, from, to, pageable)
                .map(xpEventMapper::toAdminResponse);
        return PageResponse.of(page);
    }

    private void evaluateSourceSpecificBadges(long userId, XpSource source) {
        if (source == null) {
            return;
        }
        switch (source) {
            case BATTLE_WIN -> badgeAwardService.evaluateAndAward(userId, BadgeConditionType.BATTLE_WINS);
            case SEGMENT_DICTATION, SEGMENT_SHADOWING -> badgeAwardService
                    .evaluateAndAward(userId, BadgeConditionType.SEGMENT_COMPLETED);
            case FLASHCARD_REVIEW -> badgeAwardService.evaluateAndAward(userId, BadgeConditionType.WORDS_LEARNED);
            default -> { /* No specific badge condition for other sources */ }
        }
    }
}
