package com.elingo.admin.gamification.dto.request;

import com.elingo.gamification.entity.XpSource;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.AssertTrue;
import org.springframework.format.annotation.DateTimeFormat;

import java.time.Duration;
import java.time.LocalDateTime;

@Schema(description = "Filter criteria for querying a user's XP event history")
public record AdminXpEventFilterRequest(
        @Schema(description = "Filter by XP source", example = "ADMIN_ADJUST")
        XpSource source,

        @Schema(description = "Start timestamp (ISO-8601)", example = "2026-11-01T00:00:00")
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME)
        LocalDateTime from,

        @Schema(description = "End timestamp (ISO-8601)", example = "2026-11-30T23:59:59")
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME)
        LocalDateTime to
) {
    @AssertTrue(message = "INVALID_REQUEST")
    @Schema(hidden = true)
    public boolean isValidDateRange() {
        if (from == null || to == null) {
            return true;
        }
        return !from.isAfter(to) && Duration.between(from, to).toDays() <= 366;
    }
}
