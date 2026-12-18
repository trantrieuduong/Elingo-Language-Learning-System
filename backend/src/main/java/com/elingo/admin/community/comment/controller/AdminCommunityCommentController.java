package com.elingo.admin.community.comment.controller;

import com.elingo.admin.common.constant.AdminApiPaths;
import com.elingo.admin.community.comment.service.AdminCommunityCommentService;
import com.elingo.common.annotation.CurrentUserId;
import com.elingo.common.dto.ApiResponse;
import com.elingo.common.dto.PageResponse;
import com.elingo.community.dto.request.AdminCommentSearchRequest;
import com.elingo.community.dto.response.AdminCommentDetailResponse;
import com.elingo.community.dto.response.AdminCommentResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@Validated
@RestController
@RequestMapping(AdminApiPaths.COMMUNITY_COMMENTS)
@PreAuthorize("hasRole('ADMIN')")
@RequiredArgsConstructor
@Tag(
        name = "Admin - Community Comments",
        description = "Management endpoints for viewing and deleting community comments in the admin console"
)
public class AdminCommunityCommentController {

    private final AdminCommunityCommentService adminCommunityCommentService;

    @GetMapping
    @Operation(
            summary = "Search and filter comments",
            description = "Retrieves a paginated list of community comments filtered by post ID, author ID, parent comment ID, and content keyword. Allowed sort fields: id, createdAt."
    )
    @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "200",
            description = "Paginated list of comments retrieved successfully"
    )
    @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "400",
            description = "Bad Request - INVALID_REQUEST, KEYWORD_INVALID, or INVALID_SORT",
            content = @Content(schema = @Schema(implementation = ApiResponse.class))
    )
    @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "401",
            description = "Unauthorized - Authentication token is missing or expired",
            content = @Content(schema = @Schema(implementation = ApiResponse.class))
    )
    @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "403",
            description = "Forbidden - Admin privileges required",
            content = @Content(schema = @Schema(implementation = ApiResponse.class))
    )
    public ApiResponse<PageResponse<AdminCommentResponse>> searchComments(
            @Valid @ParameterObject AdminCommentSearchRequest filter,
            @ParameterObject @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {
        return ApiResponse.<PageResponse<AdminCommentResponse>>builder()
                .success(true)
                .data(adminCommunityCommentService.search(filter, pageable))
                .build();
    }

    @GetMapping("/{commentId}")
    @Operation(
            summary = "Get comment detail",
            description = "Retrieves full details of a comment including its author, optional parent comment context, and full parent post context regardless of post publication status."
    )
    @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "200",
            description = "Comment detail retrieved successfully"
    )
    @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "400",
            description = "Bad Request - INVALID_REQUEST",
            content = @Content(schema = @Schema(implementation = ApiResponse.class))
    )
    @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "401",
            description = "Unauthorized - Authentication token is missing or expired",
            content = @Content(schema = @Schema(implementation = ApiResponse.class))
    )
    @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "403",
            description = "Forbidden - Admin privileges required",
            content = @Content(schema = @Schema(implementation = ApiResponse.class))
    )
    @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "404",
            description = "Not Found - COMMENT_NOT_FOUND",
            content = @Content(schema = @Schema(implementation = ApiResponse.class))
    )
    public ApiResponse<AdminCommentDetailResponse> getCommentById(
            @Parameter(description = "Identifier of the comment", example = "310", required = true)
            @PathVariable @Positive(message = "INVALID_REQUEST") Long commentId) {
        return ApiResponse.<AdminCommentDetailResponse>builder()
                .success(true)
                .data(adminCommunityCommentService.getById(commentId))
                .build();
    }

    @GetMapping("/{commentId}/replies")
    @Operation(
            summary = "Get replies of a comment",
            description = "Retrieves a paginated list of direct replies belonging to the specified parent comment. Allowed sort fields: id, createdAt."
    )
    @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "200",
            description = "Paginated list of comment replies retrieved successfully"
    )
    @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "400",
            description = "Bad Request - INVALID_REQUEST or INVALID_SORT",
            content = @Content(schema = @Schema(implementation = ApiResponse.class))
    )
    @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "401",
            description = "Unauthorized - Authentication token is missing or expired",
            content = @Content(schema = @Schema(implementation = ApiResponse.class))
    )
    @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "403",
            description = "Forbidden - Admin privileges required",
            content = @Content(schema = @Schema(implementation = ApiResponse.class))
    )
    @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "404",
            description = "Not Found - COMMENT_NOT_FOUND",
            content = @Content(schema = @Schema(implementation = ApiResponse.class))
    )
    public ApiResponse<PageResponse<AdminCommentResponse>> getCommentReplies(
            @Parameter(description = "Identifier of the parent comment", example = "300", required = true)
            @PathVariable @Positive(message = "INVALID_REQUEST") Long commentId,
            @ParameterObject @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.ASC) Pageable pageable) {
        return ApiResponse.<PageResponse<AdminCommentResponse>>builder()
                .success(true)
                .data(adminCommunityCommentService.getReplies(commentId, pageable))
                .build();
    }

    @DeleteMapping("/{commentId}")
    @Operation(
            summary = "Delete a comment by admin",
            description = "Hard-deletes a comment along with its replies and attached images, updates the post comment count, and records audit action COMMENT_DELETE."
    )
    @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "200",
            description = "Comment deleted successfully"
    )
    @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "400",
            description = "Bad Request - INVALID_REQUEST",
            content = @Content(schema = @Schema(implementation = ApiResponse.class))
    )
    @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "401",
            description = "Unauthorized - Authentication token is missing or expired",
            content = @Content(schema = @Schema(implementation = ApiResponse.class))
    )
    @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "403",
            description = "Forbidden - Admin privileges required",
            content = @Content(schema = @Schema(implementation = ApiResponse.class))
    )
    @io.swagger.v3.oas.annotations.responses.ApiResponse(
            responseCode = "404",
            description = "Not Found - COMMENT_NOT_FOUND",
            content = @Content(schema = @Schema(implementation = ApiResponse.class))
    )
    public ApiResponse<Void> deleteComment(
            @CurrentUserId Long adminId,
            @Parameter(description = "Identifier of the comment to delete", example = "310", required = true)
            @PathVariable @Positive(message = "INVALID_REQUEST") Long commentId,
            @Parameter(description = "Administrative reason for deleting the comment", example = "Spam or abusive language", required = true)
            @RequestParam
            @NotBlank(message = "INVALID_REQUEST")
            @Size(max = 500, message = "INVALID_REQUEST")
            String reason) {
        adminCommunityCommentService.delete(adminId, commentId, reason);
        return ApiResponse.<Void>builder()
                .success(true)
                .build();
    }
}
