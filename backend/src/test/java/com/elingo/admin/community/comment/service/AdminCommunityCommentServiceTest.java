package com.elingo.admin.community.comment.service;

import com.elingo.admin.community.comment.service.impl.AdminCommunityCommentServiceImpl;
import com.elingo.common.dto.PageResponse;
import com.elingo.common.exception.AppError;
import com.elingo.common.exception.AppException;
import com.elingo.community.dto.request.AdminCommentSearchRequest;
import com.elingo.community.dto.response.AdminCommentDetailResponse;
import com.elingo.community.dto.response.AdminCommentResponse;
import com.elingo.community.dto.response.AuthorResponse;
import com.elingo.community.entity.PostStatus;
import com.elingo.community.service.CommentService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

import java.time.LocalDateTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
@Tag("unit")
@DisplayName("AdminCommunityCommentService")
class AdminCommunityCommentServiceTest {

    @Mock
    private CommentService commentService;

    @InjectMocks
    private AdminCommunityCommentServiceImpl adminCommunityCommentService;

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
    @DisplayName("search")
    class Search {

        @ParameterizedTest
        @ValueSource(strings = {"id", "createdAt"})
        @DisplayName("should delegate to commentService when sort field is allowed")
        void shouldDelegate_whenSortAllowed(String sortField) {
            AdminCommentSearchRequest filter = new AdminCommentSearchRequest(105L, null, null, "sample");
            Pageable pageable = PageRequest.of(0, 20, Sort.by(sortField).descending());
            PageResponse<AdminCommentResponse> expected = new PageResponse<>(
                    List.of(SAMPLE_COMMENT), 1, 20, 1L, 1, true);
            when(commentService.searchCommentsForAdmin(filter, pageable)).thenReturn(expected);

            PageResponse<AdminCommentResponse> result = adminCommunityCommentService.search(filter, pageable);

            assertThat(result).isEqualTo(expected);
            verify(commentService).searchCommentsForAdmin(filter, pageable);
        }

        @Test
        @DisplayName("should delegate to commentService when pageable is unsorted")
        void shouldDelegate_whenUnsorted() {
            AdminCommentSearchRequest filter = new AdminCommentSearchRequest(null, null, null, null);
            Pageable pageable = PageRequest.of(0, 20);
            PageResponse<AdminCommentResponse> expected = new PageResponse<>(List.of(), 1, 20, 0L, 0, true);
            when(commentService.searchCommentsForAdmin(filter, pageable)).thenReturn(expected);

            PageResponse<AdminCommentResponse> result = adminCommunityCommentService.search(filter, pageable);

            assertThat(result).isEqualTo(expected);
            verify(commentService).searchCommentsForAdmin(filter, pageable);
        }

        @ParameterizedTest
        @ValueSource(strings = {"content", "likeCount", "userId", "unknown"})
        @DisplayName("should throw INVALID_SORT when sort field is not in whitelist")
        void shouldThrowInvalidSort_whenNotAllowed(String sortField) {
            AdminCommentSearchRequest filter = new AdminCommentSearchRequest(null, null, null, null);
            Pageable pageable = PageRequest.of(0, 20, Sort.by(sortField));

            assertThatThrownBy(() -> adminCommunityCommentService.search(filter, pageable))
                    .isInstanceOf(AppException.class)
                    .satisfies(ex -> assertThat(((AppException) ex).getAppError())
                            .isEqualTo(AppError.INVALID_SORT));
            verify(commentService, never()).searchCommentsForAdmin(any(), any());
        }
    }

    @Nested
    @DisplayName("getById")
    class GetById {

        @Test
        @DisplayName("should delegate getById to commentService")
        void shouldReturnDetail() {
            when(commentService.getCommentDetailForAdmin(COMMENT_ID)).thenReturn(SAMPLE_DETAIL);

            AdminCommentDetailResponse result = adminCommunityCommentService.getById(COMMENT_ID);

            assertThat(result).isEqualTo(SAMPLE_DETAIL);
            verify(commentService).getCommentDetailForAdmin(COMMENT_ID);
        }
    }

    @Nested
    @DisplayName("getReplies")
    class GetReplies {

        @ParameterizedTest
        @ValueSource(strings = {"id", "createdAt"})
        @DisplayName("should delegate getReplies to commentService when sort field is allowed")
        void shouldDelegate_whenSortAllowed(String sortField) {
            Pageable pageable = PageRequest.of(0, 20, Sort.by(sortField).ascending());
            PageResponse<AdminCommentResponse> expected = new PageResponse<>(
                    List.of(SAMPLE_COMMENT), 1, 20, 1L, 1, true);
            when(commentService.getCommentRepliesForAdmin(COMMENT_ID, pageable)).thenReturn(expected);

            PageResponse<AdminCommentResponse> result = adminCommunityCommentService.getReplies(COMMENT_ID, pageable);

            assertThat(result).isEqualTo(expected);
            verify(commentService).getCommentRepliesForAdmin(COMMENT_ID, pageable);
        }

        @ParameterizedTest
        @ValueSource(strings = {"likeCount", "content", "unknown"})
        @DisplayName("should throw INVALID_SORT when sort field is not in whitelist")
        void shouldThrowInvalidSort_whenNotAllowed(String sortField) {
            Pageable pageable = PageRequest.of(0, 20, Sort.by(sortField));

            assertThatThrownBy(() -> adminCommunityCommentService.getReplies(COMMENT_ID, pageable))
                    .isInstanceOf(AppException.class)
                    .satisfies(ex -> assertThat(((AppException) ex).getAppError())
                            .isEqualTo(AppError.INVALID_SORT));
            verify(commentService, never()).getCommentRepliesForAdmin(any(), any());
        }
    }

    @Nested
    @DisplayName("delete")
    class Delete {

        @Test
        @DisplayName("should delegate delete to commentService")
        void shouldDeleteComment() {
            adminCommunityCommentService.delete(ADMIN_ID, COMMENT_ID, "Spam content");

            verify(commentService).deleteCommentByAdmin(ADMIN_ID, COMMENT_ID);
        }
    }
}
