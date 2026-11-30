package com.elingo.admin.users.dto.request;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

@Schema(description = "Request payload for resetting a user's password by an administrator")
public record ResetUserPasswordRequest(
        @Schema(
                description = "Administrative reason for resetting the user's password",
                example = "User requested account recovery after losing access to their device",
                requiredMode = Schema.RequiredMode.REQUIRED,
                maxLength = 500
        )
        @NotBlank(message = "INVALID_REQUEST")
        @Size(max = 500, message = "INVALID_REQUEST")
        String reason
) {
}
