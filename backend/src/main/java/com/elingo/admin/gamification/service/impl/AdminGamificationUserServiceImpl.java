package com.elingo.admin.gamification.service.impl;

import com.elingo.admin.audit.annotation.Audited;
import com.elingo.admin.audit.entity.AdminAuditAction;
import com.elingo.admin.audit.entity.AdminAuditTargetType;
import com.elingo.admin.common.util.AdminPageables;
import com.elingo.admin.gamification.dto.request.AdjustUserXpRequest;
import com.elingo.admin.gamification.dto.request.AdminXpEventFilterRequest;
import com.elingo.admin.gamification.service.AdminGamificationUserService;
import com.elingo.common.dto.PageResponse;
import com.elingo.gamification.dto.response.AdminUserGamificationProfileResponse;
import com.elingo.gamification.dto.response.AdminXpAdjustmentResponse;
import com.elingo.gamification.dto.response.AdminXpEventResponse;
import com.elingo.gamification.service.XpService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import java.util.Set;

@Service
@RequiredArgsConstructor
@Slf4j(topic = "ADMIN-GAMIFICATION-USER-SERVICE")
public class AdminGamificationUserServiceImpl implements AdminGamificationUserService {

    private static final Set<String> ALLOWED_XP_EVENT_SORTS = Set.of("createdAt");

    private final XpService xpService;

    @Override
    public AdminUserGamificationProfileResponse getUserGamificationProfile(Long userId) {
        return xpService.getUserGamificationProfileForAdmin(userId);
    }

    @Override
    public PageResponse<AdminXpEventResponse> getUserXpEvents(
            Long userId,
            AdminXpEventFilterRequest filter,
            Pageable pageable
    ) {
        Pageable sanitized = AdminPageables.sanitize(pageable, ALLOWED_XP_EVENT_SORTS);
        return xpService.getUserXpEventsForAdmin(
                userId,
                filter.source(),
                filter.from(),
                filter.to(),
                sanitized
        );
    }

    @Override
    @Audited(
            action = AdminAuditAction.USER_XP_ADJUST,
            target = AdminAuditTargetType.USER,
            targetId = "#userId",
            detail = "'Adjust XP amount=' + #request.amount() + ', reason=' + #request.reason()"
    )
    public AdminXpAdjustmentResponse adjustUserXp(Long userId, AdjustUserXpRequest request, Long adminId) {
        AdminXpAdjustmentResponse result = xpService.adjustXpByAdmin(userId, request.amount(), adminId);
        log.info("User XP adjusted targetUserId={} amount={} totalXp={}",
                userId, request.amount(), result.totalXp());
        return result;
    }
}
