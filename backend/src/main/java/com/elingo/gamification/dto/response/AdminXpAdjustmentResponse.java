package com.elingo.gamification.dto.response;

import io.swagger.v3.oas.annotations.media.Schema;

@Schema(description = "Result of an admin manual XP adjustment for a user")
public record AdminXpAdjustmentResponse(
        @Schema(description = "Target user ID", example = "42")
        Long userId,

        @Schema(description = "User's total XP before adjustment", example = "250")
        Integer previousXp,

        @Schema(description = "XP amount adjusted (positive or negative)", example = "-50")
        Integer adjustedAmount,

        @Schema(description = "User's total XP after adjustment", example = "200")
        Integer totalXp,

        @Schema(description = "User's level number before adjustment", example = "3")
        Integer previousLevel,

        @Schema(description = "User's level number after adjustment", example = "2")
        Integer currentLevel
) {
}
