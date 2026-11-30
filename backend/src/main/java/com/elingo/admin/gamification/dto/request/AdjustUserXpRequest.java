package com.elingo.admin.gamification.dto.request;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

@Schema(description = "Request payload to manually adjust a user's XP")
public record AdjustUserXpRequest(
        @Schema(
                description = "XP amount to add (positive) or deduct (negative). Must not be 0",
                example = "-50",
                requiredMode = Schema.RequiredMode.REQUIRED
        )
        @NotNull(message = "INVALID_XP_AMOUNT")
        @Min(value = -100000, message = "INVALID_XP_AMOUNT")
        @Max(value = 100000, message = "INVALID_XP_AMOUNT")
        Integer amount,

        @Schema(
                description = "Reason for adjusting the user's XP",
                example = "Deduct XP due to detected farming behavior",
                requiredMode = Schema.RequiredMode.REQUIRED,
                maxLength = 500
        )
        @NotBlank(message = "INVALID_XP_ADJUST_REASON")
        @Size(max = 500, message = "INVALID_XP_ADJUST_REASON")
        String reason
) {
    @AssertTrue(message = "INVALID_XP_AMOUNT")
    @Schema(hidden = true)
    public boolean isNonZeroAmount() {
        return amount == null || amount != 0;
    }
}
