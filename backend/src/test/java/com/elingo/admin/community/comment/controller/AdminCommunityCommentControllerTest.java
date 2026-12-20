package com.elingo.admin.community.comment.controller;

import com.elingo.admin.community.comment.service.AdminCommunityCommentService;
import com.elingo.common.dto.ApiResponse;
import com.elingo.common.dto.PageResponse;
import com.elingo.common.exception.AppError;
import com.elingo.common.exception.AppException;
import com.elingo.community.dto.request.AdminCommentSearchRequest;
import com.elingo.community.dto.response.AdminCommentDetailResponse;
import com.elingo.community.dto.response.AdminCommentResponse;
import com.elingo.community.dto.response.AuthorResponse;
import com.elingo.community.entity.PostStatus;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;

import java.time.LocalDateTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
@Tag("unit")
@DisplayName("AdminCommunityCommentController")
class AdminCommunityCommentControllerTest {

    @Mock
    private AdminCommunityCommentService adminCommunityCommentService;

    @InjectMocks
    private AdminCommunityCommentController adminCommunityCommentController;

    private static final Long ADMIN_ID = 1L;
    private static final Long COMMENT_ID = 310L;

    private static final AuthorResponse SAMPLE_AUTHOR = new AuthorResponse(15L, "jane_doe", "Jane Doe", null);

    private static final AdminCommentResponse SAMPLE_COMMENT = new AdminCommentResponse(
            COMMENT_ID, 105L, "Sample Post", PostStatus.PUBLISHED, null,
            "Sample comment", null, 3, 1, SAMPLE_AUTHOR,
            LocalDateTime.now(), LocalDateTime.now()
    );

    private static final AdminCommentDetailResponse SAMPLE_DETAIL = new AdminCommentDetailResponse(
            COMMENT_ID, null, "Sample comment", null, 3, 1, SAMPLE_AUTHOR, null,
            new AdminCommentDetailResponse.PostContext(
                    105L, 1L, "Grammar", "Sample Post", "Post body",
                    PostStatus.PUBLISHED, 10, 5, SAMPLE_AUTHOR, List.of(),
                    LocalDateTime.now(), LocalDateTime.now()
            ),
            LocalDateTime.now(), LocalDateTime.now()
    );

    @Nested
    @DisplayName("searchComments")
    class SearchComments {

        @Test
        @DisplayName("should return ApiResponse with PageResponse")
        void shouldReturnPageResponse() {
            AdminCommentSearchRequest filter = new AdminCommentSearchRequest(105L, null, null, "sample");
            Pageable pageable = PageRequest.of(0, 20);
            PageResponse<AdminCommentResponse> page = new PageResponse<>(
                    List.of(SAMPLE_COMMENT), 1, 20, 1L, 1, true);
            when(adminCommunityCommentService.search(filter, pageable)).thenReturn(page);

            ApiResponse<PageResponse<AdminCommentResponse>> response =
                    adminCommunityCommentController.searchComments(filter, pageable);

            assertThat(response.isSuccess()).isTrue();
            assertThat(response.getData()).isEqualTo(page);
            verify(adminCommunityCommentService).search(filter, pageable);
        }
    }

    @Nested
    @DisplayName("getCommentById")
    class GetCommentById {

        @Test
        @DisplayName("should return ApiResponse with comment detail")
        void shouldReturnDetail() {
            when(adminCommunityCommentService.getById(COMMENT_ID)).thenReturn(SAMPLE_DETAIL);

            ApiResponse<AdminCommentDetailResponse> response =
                    adminCommunityCommentController.getCommentById(COMMENT_ID);

            assertThat(response.isSuccess()).isTrue();
            assertThat(response.getData()).isEqualTo(SAMPLE_DETAIL);
        }

        @Test
        @DisplayName("should propagate AppException when comment not found")
        void shouldPropagateNotFound() {
            when(adminCommunityCommentService.getById(COMMENT_ID))
                    .thenThrow(new AppException(AppError.COMMENT_NOT_FOUND));

            assertThatThrownBy(() -> adminCommunityCommentController.getCommentById(COMMENT_ID))
                    .isInstanceOf(AppException.class)
                    .satisfies(ex -> assertThat(((AppException) ex).getAppError())
                            .isEqualTo(AppError.COMMENT_NOT_FOUND));
        }
    }

    @Nested
    @DisplayName("getCommentReplies")
    class GetCommentReplies {

        @Test
        @DisplayName("should return ApiResponse with replies PageResponse")
        void shouldReturnRepliesPage() {
            Pageable pageable = PageRequest.of(0, 20);
            PageResponse<AdminCommentResponse> page = new PageResponse<>(
                    List.of(SAMPLE_COMMENT), 1, 20, 1L, 1, true);
            when(adminCommunityCommentService.getReplies(COMMENT_ID, pageable)).thenReturn(page);

            ApiResponse<PageResponse<AdminCommentResponse>> response =
                    adminCommunityCommentController.getCommentReplies(COMMENT_ID, pageable);

            assertThat(response.isSuccess()).isTrue();
            assertThat(response.getData()).isEqualTo(page);
            verify(adminCommunityCommentService).getReplies(COMMENT_ID, pageable);
        }

        @Test
        @DisplayName("should propagate AppException when parent comment not found")
        void shouldPropagateNotFound() {
            Pageable pageable = PageRequest.of(0, 20);
            when(adminCommunityCommentService.getReplies(COMMENT_ID, pageable))
                    .thenThrow(new AppException(AppError.COMMENT_NOT_FOUND));

            assertThatThrownBy(() -> adminCommunityCommentController.getCommentReplies(COMMENT_ID, pageable))
                    .isInstanceOf(AppException.class)
                    .satisfies(ex -> assertThat(((AppException) ex).getAppError())
                            .isEqualTo(AppError.COMMENT_NOT_FOUND));
        }
    }

    @Nested
    @DisplayName("deleteComment")
    class DeleteComment {

        @Test
        @DisplayName("should delete comment and return success ApiResponse")
        void shouldDeleteComment() {
            ApiResponse<Void> response =
                    adminCommunityCommentController.deleteComment(ADMIN_ID, COMMENT_ID, "Spam content");

            assertThat(response.isSuccess()).isTrue();
            verify(adminCommunityCommentService).delete(ADMIN_ID, COMMENT_ID, "Spam content");
        }

        @Test
        @DisplayName("should propagate AppException when comment not found")
        void shouldPropagateNotFound() {
            doThrow(new AppException(AppError.COMMENT_NOT_FOUND))
                    .when(adminCommunityCommentService).delete(ADMIN_ID, COMMENT_ID, "Spam content");

            assertThatThrownBy(() -> adminCommunityCommentController.deleteComment(ADMIN_ID, COMMENT_ID, "Spam content"))
                    .isInstanceOf(AppException.class)
                    .satisfies(ex -> assertThat(((AppException) ex).getAppError())
                            .isEqualTo(AppError.COMMENT_NOT_FOUND));
        }
    }
}
