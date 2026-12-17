package com.elingo.community.dto.response;

import com.elingo.common.annotation.BuildMediaUrl;
import com.elingo.community.entity.PostStatus;
import io.swagger.v3.oas.annotations.media.Schema;

import java.time.LocalDateTime;

@Schema(description = "Response payload containing comment summary and post reference for administration")
public record AdminCommentResponse(
        @Schema(description = "Unique identifier of the comment", example = "310")
        Long id,

        @Schema(description = "Identifier of the post this comment belongs to", example = "105")
        Long postId,

        @Schema(description = "Title of the post this comment belongs to", example = "Tips for IELTS Speaking Part 2")
        String postTitle,

        @Schema(description = "Current status of the post this comment belongs to", example = "PUBLISHED")
        PostStatus postStatus,

        @Schema(description = "Identifier of the parent comment if this comment is a reply", example = "300")
        Long parentCommentId,

        @Schema(description = "Text content of the comment", example = "Great post, thanks for sharing!")
        String content,

        @Schema(description = "Optional image URL attached to the comment")
        @BuildMediaUrl String imageUrl,

        @Schema(description = "Total number of likes on this comment", example = "4")
        Integer likeCount,

        @Schema(description = "Total number of direct replies to this comment", example = "2")
        Integer replyCount,

        @Schema(description = "Author details of the comment")
        AuthorResponse author,

        @Schema(description = "Timestamp when the comment was created", example = "2026-03-15T09:15:00")
        LocalDateTime createdAt,

        @Schema(description = "Timestamp when the comment was last updated", example = "2026-03-15T09:20:00")
        LocalDateTime updatedAt
) {
}
