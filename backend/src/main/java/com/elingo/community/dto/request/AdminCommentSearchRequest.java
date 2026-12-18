package com.elingo.community.dto.request;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

@Schema(description = "Request query parameters for searching and filtering comments in the admin console")
public record AdminCommentSearchRequest(
        @Schema(description = "Filter by post ID", example = "105")
        @Positive(message = "INVALID_REQUEST")
        Long postId,

        @Schema(description = "Filter by comment author user ID", example = "15")
        @Positive(message = "INVALID_REQUEST")
        Long userId,

        @Schema(description = "Filter by parent comment ID", example = "22")
        @Positive(message = "INVALID_REQUEST")
        Long parentCommentId,

        @Schema(description = "Keyword to search in comment content", example = "spam", maxLength = 100)
        @Size(max = 100, message = "KEYWORD_INVALID")
        String keyword
) {
}
