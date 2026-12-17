package com.elingo.admin.community.comment.service;

import com.elingo.common.dto.PageResponse;
import com.elingo.community.dto.request.AdminCommentSearchRequest;
import com.elingo.community.dto.response.AdminCommentDetailResponse;
import com.elingo.community.dto.response.AdminCommentResponse;
import org.springframework.data.domain.Pageable;

public interface AdminCommunityCommentService {

    PageResponse<AdminCommentResponse> search(AdminCommentSearchRequest filter, Pageable pageable);

    AdminCommentDetailResponse getById(Long commentId);

    PageResponse<AdminCommentResponse> getReplies(Long commentId, Pageable pageable);

    void delete(Long adminId, Long commentId, String reason);
}
