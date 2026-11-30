package com.elingo.gamification.service;

import com.elingo.common.dto.PageResponse;
import com.elingo.gamification.dto.response.AdminUserGamificationProfileResponse;
import com.elingo.gamification.dto.response.AdminXpAdjustmentResponse;
import com.elingo.gamification.dto.response.AdminXpEventResponse;
import com.elingo.gamification.entity.XpSource;
import org.springframework.data.domain.Pageable;

import java.time.LocalDateTime;

public interface XpService {
    void addXp(long userId, int amount, XpSource source, Long refId);

    AdminXpAdjustmentResponse adjustXpByAdmin(long userId, int amount, long adminId);

    AdminUserGamificationProfileResponse getUserGamificationProfileForAdmin(long userId);

    PageResponse<AdminXpEventResponse> getUserXpEventsForAdmin(
            long userId,
            XpSource source,
            LocalDateTime from,
            LocalDateTime to,
            Pageable pageable
    );
}
