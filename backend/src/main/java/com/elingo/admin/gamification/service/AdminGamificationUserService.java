package com.elingo.admin.gamification.service;

import com.elingo.admin.gamification.dto.request.AdjustUserXpRequest;
import com.elingo.admin.gamification.dto.request.AdminXpEventFilterRequest;
import com.elingo.common.dto.PageResponse;
import com.elingo.gamification.dto.response.AdminUserGamificationProfileResponse;
import com.elingo.gamification.dto.response.AdminXpAdjustmentResponse;
import com.elingo.gamification.dto.response.AdminXpEventResponse;
import org.springframework.data.domain.Pageable;

public interface AdminGamificationUserService {

    AdminUserGamificationProfileResponse getUserGamificationProfile(Long userId);

    PageResponse<AdminXpEventResponse> getUserXpEvents(
            Long userId,
            AdminXpEventFilterRequest filter,
            Pageable pageable
    );

    AdminXpAdjustmentResponse adjustUserXp(Long userId, AdjustUserXpRequest request, Long adminId);
}
