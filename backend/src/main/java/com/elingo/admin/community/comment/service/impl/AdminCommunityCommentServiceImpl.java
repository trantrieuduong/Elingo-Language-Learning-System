package com.elingo.admin.community.comment.service.impl;

import com.elingo.admin.audit.annotation.Audited;
import com.elingo.admin.audit.entity.AdminAuditAction;
import com.elingo.admin.audit.entity.AdminAuditTargetType;
import com.elingo.admin.common.util.AdminPageables;
import com.elingo.admin.community.comment.service.AdminCommunityCommentService;
import com.elingo.common.dto.PageResponse;
import com.elingo.community.dto.request.AdminCommentSearchRequest;
import com.elingo.community.dto.response.AdminCommentDetailResponse;
import com.elingo.community.dto.response.AdminCommentResponse;
import com.elingo.community.service.CommentService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;

import java.util.Set;

@Service
@RequiredArgsConstructor
@Slf4j(topic = "ADMIN-COMMUNITY-COMMENT-SERVICE")
public class AdminCommunityCommentServiceImpl implements AdminCommunityCommentService {

    private static final Set<String> ALLOWED_SORTS = Set.of("id", "createdAt");

    private final CommentService commentService;

    @Override
    public PageResponse<AdminCommentResponse> search(AdminCommentSearchRequest filter, Pageable pageable) {
        return commentService.searchCommentsForAdmin(filter, AdminPageables.sanitize(pageable, ALLOWED_SORTS));
    }

    @Override
    public AdminCommentDetailResponse getById(Long commentId) {
        return commentService.getCommentDetailForAdmin(commentId);
    }

    @Override
    public PageResponse<AdminCommentResponse> getReplies(Long commentId, Pageable pageable) {
        return commentService.getCommentRepliesForAdmin(commentId, AdminPageables.sanitize(pageable, ALLOWED_SORTS));
    }

    @Override
    @Audited(
            action = AdminAuditAction.COMMENT_DELETE,
            target = AdminAuditTargetType.COMMENT,
            targetId = "#commentId",
            detail = "#reason"
    )
    public void delete(Long adminId, Long commentId, String reason) {
        commentService.deleteCommentByAdmin(adminId, commentId);
        log.info("Comment deleted commentId={} byAdminId={}", commentId, adminId);
    }
}
