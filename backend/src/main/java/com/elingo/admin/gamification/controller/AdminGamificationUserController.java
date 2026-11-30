package com.elingo.admin.gamification.controller;

import com.elingo.admin.common.constant.AdminApiPaths;
import com.elingo.admin.gamification.dto.request.AdjustUserXpRequest;
import com.elingo.admin.gamification.dto.request.AdminXpEventFilterRequest;
import com.elingo.admin.gamification.service.AdminGamificationUserService;
import com.elingo.common.annotation.CurrentUserId;
import com.elingo.common.dto.ApiResponse;
import com.elingo.common.dto.PageResponse;
import com.elingo.gamification.dto.response.AdminUserGamificationProfileResponse;
import com.elingo.gamification.dto.response.AdminXpAdjustmentResponse;
import com.elingo.gamification.dto.response.AdminXpEventResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import lombok.RequiredArgsConstructor;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping(AdminApiPaths.GAMIFICATION_USERS)
@PreAuthorize("hasRole('ADMIN')")
@RequiredArgsConstructor
@Tag(
        name = "Admin - User Gamification",
        description = "Endpoints for inspecting user gamification profiles, XP history, and manually adjusting XP"
)
public class AdminGamificationUserController {

    private final AdminGamificationUserService adminGamificationUserService;

    @GetMapping("/{userId}")
    @Operation(
            summary = "Get user gamification profile",
            description = "Retrieves a user's total XP, level, learning streak, and earned badges. Requires ADMIN role."
    )
    @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "200",
            description = "User gamification profile retrieved successfully"
    )
    @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "400",
            description = "Validation error: INVALID_REQUEST",
            content = @Content(schema = @Schema(implementation = ApiResponse.class))
    )
    @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "401",
            description = "Unauthorized: UNAUTHENTICATED",
            content = @Content(schema = @Schema(implementation = ApiResponse.class))
    )
    @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "403",
            description = "Forbidden: ACCESS_DENIED",
            content = @Content(schema = @Schema(implementation = ApiResponse.class))
    )
    @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "404",
            description = "User not found: USER_NOT_FOUND",
            content = @Content(schema = @Schema(implementation = ApiResponse.class))
    )
    public ApiResponse<AdminUserGamificationProfileResponse> getUserGamificationProfile(
            @Parameter(description = "Target user ID", example = "42")
            @PathVariable @Positive(message = "INVALID_REQUEST") Long userId
    ) {
        return ApiResponse.<AdminUserGamificationProfileResponse>builder()
                .success(true)
                .data(adminGamificationUserService.getUserGamificationProfile(userId))
                .build();
    }

    @GetMapping("/{userId}/xp-events")
    @Operation(
            summary = "Get user XP event history",
            description = "Retrieves paginated XP event history for a user, optionally filtered by source and date range. Allowed sort: createdAt. Requires ADMIN role."
    )
    @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "200",
            description = "User XP event history retrieved successfully"
    )
    @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "400",
            description = "Invalid filter or sort parameter: INVALID_REQUEST, INVALID_SORT",
            content = @Content(schema = @Schema(implementation = ApiResponse.class))
    )
    @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "401",
            description = "Unauthorized: UNAUTHENTICATED",
            content = @Content(schema = @Schema(implementation = ApiResponse.class))
    )
    @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "403",
            description = "Forbidden: ACCESS_DENIED",
            content = @Content(schema = @Schema(implementation = ApiResponse.class))
    )
    @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "404",
            description = "User not found: USER_NOT_FOUND",
            content = @Content(schema = @Schema(implementation = ApiResponse.class))
    )
    public ApiResponse<PageResponse<AdminXpEventResponse>> getUserXpEvents(
            @Parameter(description = "Target user ID", example = "42")
            @PathVariable @Positive(message = "INVALID_REQUEST") Long userId,

            @Valid @ParameterObject AdminXpEventFilterRequest filter,

            @ParameterObject
            @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC)
            Pageable pageable
    ) {
        return ApiResponse.<PageResponse<AdminXpEventResponse>>builder()
                .success(true)
                .data(adminGamificationUserService.getUserXpEvents(userId, filter, pageable))
                .build();
    }

    @PostMapping("/{userId}/xp-adjustments")
    @Operation(
            summary = "Adjust user XP manually",
            description = "Adds or deducts XP for a user with source ADMIN_ADJUST, recalculates level (can level down if XP drops), records audit action USER_XP_ADJUST, and does not affect weekly/monthly leaderboards. Requires ADMIN role."
    )
    @io.swagger.v3.oas.annotations.parameters.RequestBody(
            description = "Manual XP adjustment payload",
            required = true,
            content = @Content(schema = @Schema(implementation = AdjustUserXpRequest.class))
    )
    @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "200",
            description = "User XP adjusted successfully"
    )
    @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "400",
            description = "Invalid request or insufficient XP: INVALID_XP_AMOUNT, INVALID_XP_ADJUST_REASON, INSUFFICIENT_XP, INVALID_REQUEST",
            content = @Content(schema = @Schema(implementation = ApiResponse.class))
    )
    @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "401",
            description = "Unauthorized: UNAUTHENTICATED",
            content = @Content(schema = @Schema(implementation = ApiResponse.class))
    )
    @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "403",
            description = "Forbidden: ACCESS_DENIED",
            content = @Content(schema = @Schema(implementation = ApiResponse.class))
    )
    @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "404",
            description = "User not found: USER_NOT_FOUND",
            content = @Content(schema = @Schema(implementation = ApiResponse.class))
    )
    public ApiResponse<AdminXpAdjustmentResponse> adjustUserXp(
            @Parameter(description = "Target user ID", example = "42")
            @PathVariable @Positive(message = "INVALID_REQUEST") Long userId,

            @Valid @RequestBody AdjustUserXpRequest request,

            @CurrentUserId Long adminId
    ) {
        return ApiResponse.<AdminXpAdjustmentResponse>builder()
                .success(true)
                .data(adminGamificationUserService.adjustUserXp(userId, request, adminId))
                .build();
    }
}
