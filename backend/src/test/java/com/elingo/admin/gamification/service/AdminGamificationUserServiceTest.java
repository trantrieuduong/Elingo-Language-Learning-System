package com.elingo.admin.gamification.service;

import com.elingo.admin.gamification.dto.request.AdjustUserXpRequest;
import com.elingo.admin.gamification.dto.request.AdminXpEventFilterRequest;
import com.elingo.admin.gamification.service.impl.AdminGamificationUserServiceImpl;
import com.elingo.common.dto.PageResponse;
import com.elingo.common.exception.AppError;
import com.elingo.common.exception.AppException;
import com.elingo.gamification.dto.response.AdminUserGamificationProfileResponse;
import com.elingo.gamification.dto.response.AdminXpAdjustmentResponse;
import com.elingo.gamification.dto.response.AdminXpEventResponse;
import com.elingo.gamification.entity.XpSource;
import com.elingo.gamification.service.XpService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

import java.time.LocalDateTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
@Tag("unit")
@DisplayName("AdminGamificationUserService")
class AdminGamificationUserServiceTest {

    @Mock
    private XpService xpService;

    @InjectMocks
    private AdminGamificationUserServiceImpl adminGamificationUserService;

    private static final Long USER_ID = 42L;
    private static final Long ADMIN_ID = 1L;

    @Nested
    @DisplayName("getUserGamificationProfile")
    class GetUserGamificationProfile {

        @Test
        @DisplayName("should return user gamification profile when user exists")
        void shouldReturnProfile_whenUserExists() {
            AdminUserGamificationProfileResponse expected = new AdminUserGamificationProfileResponse(
                    USER_ID, 200, 2, "Explorer", LocalDateTime.now(), 5, 10, null, 0, List.of()
            );
            when(xpService.getUserGamificationProfileForAdmin(USER_ID)).thenReturn(expected);

            AdminUserGamificationProfileResponse result = adminGamificationUserService.getUserGamificationProfile(USER_ID);

            assertThat(result).isEqualTo(expected);
            verify(xpService).getUserGamificationProfileForAdmin(USER_ID);
        }

        @Test
        @DisplayName("should propagate USER_NOT_FOUND when user does not exist")
        void shouldPropagateUserNotFound_whenUserDoesNotExist() {
            when(xpService.getUserGamificationProfileForAdmin(USER_ID))
                    .thenThrow(new AppException(AppError.USER_NOT_FOUND));

            assertThatThrownBy(() -> adminGamificationUserService.getUserGamificationProfile(USER_ID))
                    .isInstanceOf(AppException.class)
                    .satisfies(ex -> assertThat(((AppException) ex).getAppError()).isEqualTo(AppError.USER_NOT_FOUND));
        }
    }

    @Nested
    @DisplayName("getUserXpEvents")
    class GetUserXpEvents {

        @Test
        @DisplayName("should return paged XP events when sort property is allowed")
        void shouldReturnPagedXpEvents_whenSortPropertyIsAllowed() {
            LocalDateTime from = LocalDateTime.now().minusDays(7);
            LocalDateTime to = LocalDateTime.now();
            AdminXpEventFilterRequest filter = new AdminXpEventFilterRequest(XpSource.ADMIN_ADJUST, from, to);
            Pageable pageable = PageRequest.of(0, 20, Sort.by(Sort.Direction.DESC, "createdAt"));
            PageResponse<AdminXpEventResponse> expected = new PageResponse<>(List.of(), 1, 20, 0L, 0, true);

            when(xpService.getUserXpEventsForAdmin(USER_ID, XpSource.ADMIN_ADJUST, from, to, pageable))
                    .thenReturn(expected);

            PageResponse<AdminXpEventResponse> result = adminGamificationUserService.getUserXpEvents(
                    USER_ID, filter, pageable
            );

            assertThat(result).isEqualTo(expected);
            verify(xpService).getUserXpEventsForAdmin(USER_ID, XpSource.ADMIN_ADJUST, from, to, pageable);
        }

        @Test
        @DisplayName("should return paged XP events when pageable is unsorted")
        void shouldReturnPagedXpEvents_whenPageableIsUnsorted() {
            AdminXpEventFilterRequest filter = new AdminXpEventFilterRequest(null, null, null);
            Pageable pageable = PageRequest.of(0, 20);
            PageResponse<AdminXpEventResponse> expected = new PageResponse<>(List.of(), 1, 20, 0L, 0, true);

            when(xpService.getUserXpEventsForAdmin(USER_ID, null, null, null, pageable))
                    .thenReturn(expected);

            PageResponse<AdminXpEventResponse> result = adminGamificationUserService.getUserXpEvents(
                    USER_ID, filter, pageable
            );

            assertThat(result).isEqualTo(expected);
        }

        @Test
        @DisplayName("should throw INVALID_SORT when sort property is not in whitelist")
        void shouldThrowInvalidSort_whenSortPropertyIsNotAllowed() {
            AdminXpEventFilterRequest filter = new AdminXpEventFilterRequest(null, null, null);
            Pageable pageable = PageRequest.of(0, 20, Sort.by("amount"));

            assertThatThrownBy(() -> adminGamificationUserService.getUserXpEvents(USER_ID, filter, pageable))
                    .isInstanceOf(AppException.class)
                    .satisfies(ex -> assertThat(((AppException) ex).getAppError()).isEqualTo(AppError.INVALID_SORT));

            verifyNoInteractions(xpService);
        }
    }

    @Nested
    @DisplayName("adjustUserXp")
    class AdjustUserXp {

        @Test
        @DisplayName("should delegate XP adjustment and return response when request is valid")
        void shouldAdjustXp_whenRequestIsValid() {
            AdjustUserXpRequest request = new AdjustUserXpRequest(-50, "Deduct invalid XP");
            AdminXpAdjustmentResponse expected = new AdminXpAdjustmentResponse(USER_ID, 120, -50, 70, 2, 1);

            when(xpService.adjustXpByAdmin(USER_ID, -50, ADMIN_ID)).thenReturn(expected);

            AdminXpAdjustmentResponse result = adminGamificationUserService.adjustUserXp(USER_ID, request, ADMIN_ID);

            assertThat(result).isEqualTo(expected);
            verify(xpService).adjustXpByAdmin(USER_ID, -50, ADMIN_ID);
        }

        @Test
        @DisplayName("should propagate INSUFFICIENT_XP when deduction exceeds user balance")
        void shouldPropagateInsufficientXp_whenDeductionExceedsBalance() {
            AdjustUserXpRequest request = new AdjustUserXpRequest(-500, "Deduct too much");
            when(xpService.adjustXpByAdmin(USER_ID, -500, ADMIN_ID))
                    .thenThrow(new AppException(AppError.INSUFFICIENT_XP));

            assertThatThrownBy(() -> adminGamificationUserService.adjustUserXp(USER_ID, request, ADMIN_ID))
                    .isInstanceOf(AppException.class)
                    .satisfies(ex -> assertThat(((AppException) ex).getAppError()).isEqualTo(AppError.INSUFFICIENT_XP));
        }
    }
}
