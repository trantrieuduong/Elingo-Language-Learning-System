package com.elingo.admin.gamification.controller;

import com.elingo.admin.gamification.dto.request.AdjustUserXpRequest;
import com.elingo.admin.gamification.dto.request.AdminXpEventFilterRequest;
import com.elingo.admin.gamification.service.AdminGamificationUserService;
import com.elingo.common.dto.ApiResponse;
import com.elingo.common.dto.PageResponse;
import com.elingo.common.exception.AppError;
import com.elingo.common.exception.AppException;
import com.elingo.gamification.dto.response.AdminUserGamificationProfileResponse;
import com.elingo.gamification.dto.response.AdminXpAdjustmentResponse;
import com.elingo.gamification.dto.response.AdminXpEventResponse;
import com.elingo.gamification.entity.XpSource;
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

import java.time.LocalDateTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
@Tag("unit")
@DisplayName("AdminGamificationUserController")
class AdminGamificationUserControllerTest {

    @Mock
    private AdminGamificationUserService adminGamificationUserService;

    @InjectMocks
    private AdminGamificationUserController controller;

    private static final Long USER_ID = 42L;
    private static final Long ADMIN_ID = 1L;

    @Nested
    @DisplayName("getUserGamificationProfile")
    class GetUserGamificationProfile {

        @Test
        @DisplayName("should return user gamification profile when user exists")
        void shouldReturnProfile_whenUserExists() {
            AdminUserGamificationProfileResponse profile = new AdminUserGamificationProfileResponse(
                    USER_ID, 200, 2, "Explorer", LocalDateTime.now(), 5, 10, null, 0, List.of()
            );
            when(adminGamificationUserService.getUserGamificationProfile(USER_ID)).thenReturn(profile);

            ApiResponse<AdminUserGamificationProfileResponse> response = controller.getUserGamificationProfile(USER_ID);

            assertThat(response.isSuccess()).isTrue();
            assertThat(response.getData()).isEqualTo(profile);
            verify(adminGamificationUserService).getUserGamificationProfile(USER_ID);
        }

        @Test
        @DisplayName("should propagate USER_NOT_FOUND when user does not exist")
        void shouldPropagateUserNotFound_whenUserDoesNotExist() {
            when(adminGamificationUserService.getUserGamificationProfile(USER_ID))
                    .thenThrow(new AppException(AppError.USER_NOT_FOUND));

            assertThatThrownBy(() -> controller.getUserGamificationProfile(USER_ID))
                    .isInstanceOf(AppException.class)
                    .satisfies(ex -> assertThat(((AppException) ex).getAppError()).isEqualTo(AppError.USER_NOT_FOUND));
        }
    }

    @Nested
    @DisplayName("getUserXpEvents")
    class GetUserXpEvents {

        @Test
        @DisplayName("should return paginated XP events")
        void shouldReturnPagedXpEvents() {
            AdminXpEventFilterRequest filter = new AdminXpEventFilterRequest(XpSource.ADMIN_ADJUST, null, null);
            Pageable pageable = PageRequest.of(0, 20);
            AdminXpEventResponse item = new AdminXpEventResponse(
                    1L, USER_ID, XpSource.ADMIN_ADJUST, ADMIN_ID, -50, LocalDateTime.now()
            );
            PageResponse<AdminXpEventResponse> page = new PageResponse<>(List.of(item), 1, 20, 1L, 1, true);

            when(adminGamificationUserService.getUserXpEvents(USER_ID, filter, pageable)).thenReturn(page);

            ApiResponse<PageResponse<AdminXpEventResponse>> response = controller.getUserXpEvents(
                    USER_ID, filter, pageable
            );

            assertThat(response.isSuccess()).isTrue();
            assertThat(response.getData().content()).hasSize(1);
            verify(adminGamificationUserService).getUserXpEvents(USER_ID, filter, pageable);
        }

        @Test
        @DisplayName("should propagate INVALID_SORT when sort parameter is invalid")
        void shouldPropagateInvalidSort_whenSortIsInvalid() {
            AdminXpEventFilterRequest filter = new AdminXpEventFilterRequest(null, null, null);
            Pageable pageable = PageRequest.of(0, 20);
            when(adminGamificationUserService.getUserXpEvents(USER_ID, filter, pageable))
                    .thenThrow(new AppException(AppError.INVALID_SORT));

            assertThatThrownBy(() -> controller.getUserXpEvents(USER_ID, filter, pageable))
                    .isInstanceOf(AppException.class)
                    .satisfies(ex -> assertThat(((AppException) ex).getAppError()).isEqualTo(AppError.INVALID_SORT));
        }
    }

    @Nested
    @DisplayName("adjustUserXp")
    class AdjustUserXp {

        @Test
        @DisplayName("should adjust user XP and return adjustment summary")
        void shouldAdjustUserXp_whenRequestIsValid() {
            AdjustUserXpRequest request = new AdjustUserXpRequest(-50, "Penalty");
            AdminXpAdjustmentResponse adjustment = new AdminXpAdjustmentResponse(USER_ID, 120, -50, 70, 2, 1);

            when(adminGamificationUserService.adjustUserXp(USER_ID, request, ADMIN_ID)).thenReturn(adjustment);

            ApiResponse<AdminXpAdjustmentResponse> response = controller.adjustUserXp(USER_ID, request, ADMIN_ID);

            assertThat(response.isSuccess()).isTrue();
            assertThat(response.getData()).isEqualTo(adjustment);
            verify(adminGamificationUserService).adjustUserXp(USER_ID, request, ADMIN_ID);
        }

        @Test
        @DisplayName("should propagate INSUFFICIENT_XP when deduction exceeds balance")
        void shouldPropagateInsufficientXp_whenDeductionExceedsBalance() {
            AdjustUserXpRequest request = new AdjustUserXpRequest(-200, "Penalty");
            when(adminGamificationUserService.adjustUserXp(USER_ID, request, ADMIN_ID))
                    .thenThrow(new AppException(AppError.INSUFFICIENT_XP));

            assertThatThrownBy(() -> controller.adjustUserXp(USER_ID, request, ADMIN_ID))
                    .isInstanceOf(AppException.class)
                    .satisfies(ex -> assertThat(((AppException) ex).getAppError()).isEqualTo(AppError.INSUFFICIENT_XP));
        }
    }
}
