package com.elingo.community.dto.response;

import com.elingo.common.annotation.BuildMediaUrl;
import com.elingo.community.entity.PostStatus;
import io.swagger.v3.oas.annotations.media.Schema;

import java.time.LocalDateTime;
import java.util.List;

@Schema(description = "Response payload containing full comment details, optional parent comment context, and full parent post context for administration")
public record AdminCommentDetailResponse(
        @Schema(description = "Unique identifier of the comment", example = "310")
        Long id,

        @Schema(description = "Identifier of the parent comment if this comment is a reply", example = "300")
        Long parentCommentId,

        @Schema(description = "Text content of the comment", example = "This comment violates community guidelines")
        String content,

        @Schema(description = "Optional image URL attached to the comment")
        @BuildMediaUrl String imageUrl,

        @Schema(description = "Total number of likes on this comment", example = "4")
        Integer likeCount,

        @Schema(description = "Total number of direct replies to this comment", example = "2")
        Integer replyCount,

        @Schema(description = "Author details of the comment")
        AuthorResponse author,

        @Schema(description = "Parent comment context if this comment is a reply, otherwise null")
        ParentCommentContext parentComment,

        @Schema(description = "Full context of the post that this comment belongs to")
        PostContext post,

        @Schema(description = "Timestamp when the comment was created", example = "2026-03-15T09:15:00")
        LocalDateTime createdAt,

        @Schema(description = "Timestamp when the comment was last updated", example = "2026-03-15T09:20:00")
        LocalDateTime updatedAt
) {
    @Schema(description = "Summary context of the parent comment")
    public record ParentCommentContext(
            @Schema(description = "Unique identifier of the parent comment", example = "300")
            Long id,

            @Schema(description = "Text content of the parent comment")
            String content,

            @Schema(description = "Optional image URL attached to the parent comment")
            @BuildMediaUrl String imageUrl,

            @Schema(description = "Author details of the parent comment")
            AuthorResponse author,

            @Schema(description = "Timestamp when the parent comment was created", example = "2026-03-15T09:10:00")
            LocalDateTime createdAt
    ) {
    }

    @Schema(description = "Full context of the post containing the comment")
    public record PostContext(
            @Schema(description = "Unique identifier of the post", example = "105")
            Long id,

            @Schema(description = "Identifier of the post group", example = "1")
            Long groupId,

            @Schema(description = "Name of the post group", example = "English Grammar")
            String groupName,

            @Schema(description = "Title of the post", example = "Tips for IELTS Speaking Part 2")
            String title,

            @Schema(description = "Body content of the post")
            String content,

            @Schema(description = "Current status of the post", example = "PUBLISHED")
            PostStatus status,

            @Schema(description = "Total number of likes on the post", example = "12")
            Integer likeCount,

            @Schema(description = "Total number of comments on the post", example = "5")
            Integer commentCount,

            @Schema(description = "Author details of the post")
            AuthorResponse author,

            @Schema(description = "Media attachments of the post")
            List<PostMediaResponse> medias,

            @Schema(description = "Timestamp when the post was created", example = "2026-03-15T09:00:00")
            LocalDateTime createdAt,

            @Schema(description = "Timestamp when the post was last updated", example = "2026-03-15T09:30:00")
            LocalDateTime updatedAt
    ) {
    }
}
