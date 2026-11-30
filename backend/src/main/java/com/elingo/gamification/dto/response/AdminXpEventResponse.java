package com.elingo.gamification.dto.response;

import com.elingo.gamification.entity.XpSource;
import io.swagger.v3.oas.annotations.media.Schema;

import java.time.LocalDateTime;

@Schema(description = "XP event log entry for admin inspection")
public record AdminXpEventResponse(
        @Schema(description = "XP event ID", example = "1001")
        Long id,

        @Schema(description = "User ID", example = "42")
        Long userId,

        @Schema(description = "Source of the XP event", example = "ADMIN_ADJUST")
        XpSource source,

        @Schema(description = "Reference entity ID (admin ID for ADMIN_ADJUST)", example = "1")
        Long refId,

        @Schema(description = "XP amount added or deducted", example = "-50")
        Integer amount,

        @Schema(description = "Timestamp when the event occurred", example = "2026-11-30T09:30:00")
        LocalDateTime createdAt
) {
}
