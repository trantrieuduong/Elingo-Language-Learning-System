package com.elingo.gamification.dto.response;

import io.swagger.v3.oas.annotations.media.Schema;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Schema(description = "User gamification profile summary for admin console")
public record AdminUserGamificationProfileResponse(
        @Schema(description = "User ID", example = "42")
        Long userId,

        @Schema(description = "Current total XP", example = "200")
        Integer totalXp,

        @Schema(description = "Current level number", example = "2")
        Integer levelNo,

        @Schema(description = "Current level title", example = "Novice Explorer")
        String levelTitle,

        @Schema(description = "Timestamp of last XP gain", example = "2026-11-30T09:30:00")
        LocalDateTime lastXpAt,

        @Schema(description = "Current consecutive learning streak in days", example = "5")
        Integer currentStreak,

        @Schema(description = "Longest consecutive learning streak in days", example = "14")
        Integer longestStreak,

        @Schema(description = "Last active learning date", example = "2026-11-30")
        LocalDate lastActiveDate,

        @Schema(description = "Total number of earned badges", example = "3")
        Integer earnedBadgesCount,

        @Schema(description = "List of badges earned by the user")
        List<UserBadgeEarnedResponse> earnedBadges
) {
}
