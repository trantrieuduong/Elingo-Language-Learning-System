package com.elingo.community.service.impl;

import com.elingo.common.dto.CursorResponse;
import com.elingo.common.dto.PageResponse;
import com.elingo.common.enums.MediaKind;
import com.elingo.common.event.FileAttachedEvent;
import com.elingo.common.event.FileDeletedEvent;
import com.elingo.common.event.NotificationEvent;
import com.elingo.common.event.PostModeratedEvent;
import com.elingo.common.exception.AppError;
import com.elingo.common.exception.AppException;
import com.elingo.common.util.CursorUtils;
import com.elingo.community.dto.request.AdminModerationLogFilterRequest;
import com.elingo.community.dto.request.AdminPostModerationSearchRequest;
import com.elingo.community.dto.request.CreatePostRequest;
import com.elingo.community.dto.request.UpdatePostRequest;
import com.elingo.community.dto.response.AdminPostModerationDetailResponse;
import com.elingo.community.dto.response.AdminPostModerationResponse;
import com.elingo.community.dto.response.PostMediaResponse;
import com.elingo.community.dto.response.PostModerationLogResponse;
import com.elingo.community.dto.response.PostResponse;
import com.elingo.community.entity.MediaType;
import com.elingo.community.entity.ModerationAction;
import com.elingo.community.entity.ModerationActorType;
import com.elingo.community.entity.Post;
import com.elingo.community.entity.PostGroup;
import com.elingo.community.entity.PostLike;
import com.elingo.community.entity.PostLikeId;
import com.elingo.community.entity.PostMedia;
import com.elingo.community.entity.PostModerationLog;
import com.elingo.community.entity.PostStatus;
import com.elingo.community.mapper.PostMapper;
import com.elingo.community.repository.PostGroupRepository;
import com.elingo.community.repository.PostLikeRepository;
import com.elingo.community.repository.PostMediaRepository;
import com.elingo.community.repository.PostModerationLogRepository;
import com.elingo.community.repository.PostRepository;
import com.elingo.community.service.PostService;
import com.elingo.file.util.FileKey;
import com.elingo.user.entity.User;
import com.elingo.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collection;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j(topic = "POST-SERVICE")
public class PostServiceImpl implements PostService {

    private static final Set<PostStatus> ALLOWED_APPROVE_SOURCE_STATUSES = Set.of(
            PostStatus.PENDING, PostStatus.NEEDS_REVIEW, PostStatus.REJECTED);
    private static final Set<PostStatus> ALLOWED_REJECT_SOURCE_STATUSES = Set.of(
            PostStatus.PENDING, PostStatus.NEEDS_REVIEW, PostStatus.PUBLISHED);

    private final PostRepository postRepository;
    private final PostGroupRepository postGroupRepository;
    private final PostLikeRepository postLikeRepository;
    private final PostMediaRepository postMediaRepository;
    private final PostModerationLogRepository postModerationLogRepository;
    private final UserRepository userRepository;
    private final PostMapper postMapper;
    private final ApplicationEventPublisher publisher;

    @Override
    @Transactional
    public PostResponse createPost(CreatePostRequest request, Long currentUserId) {
        PostGroup group = postGroupRepository.findById(request.groupId())
                .orElseThrow(() -> new AppException(AppError.POST_GROUP_NOT_FOUND));

        User user = userRepository.findById(currentUserId)
                .orElseThrow(() -> new AppException(AppError.USER_NOT_FOUND));

        Post post = Post.builder()
                .user(user)
                .group(group)
                .title(request.title())
                .content(request.content())
                .status(PostStatus.PENDING)
                .likeCount(0)
                .commentCount(0)
                .build();

        Post savedPost = postRepository.save(post);

        List<String> mediaKeys = request.mediaUrls() != null ? request.mediaUrls() : List.of();
        for (int i = 0; i < mediaKeys.size(); i++) {
            String verifiedKey = mediaKeys.get(i);
            requireOwned(verifiedKey, currentUserId);

            String uploadsKey = requireMediaKind(verifiedKey, MediaKind.IMAGE, MediaKind.VIDEO);
            MediaKind mediaKind = FileKey.mediaKindOf(verifiedKey);
            MediaType mediaType = MediaType.valueOf(mediaKind.name());

            PostMedia media = PostMedia.builder()
                    .post(savedPost)
                    .mediaType(mediaType)
                    .mediaUrl(uploadsKey)
                    .order(i)
                    .build();

            savedPost.getMedias().add(media);
            publisher.publishEvent(new FileAttachedEvent(verifiedKey, uploadsKey));
        }

        log.info("Post created postId={} groupId={} mediaCount={}", savedPost.getId(), group.getId(), savedPost.getMedias().size());
        return postMapper.toPostResponse(savedPost, false);
    }

    @Override
    @Transactional(readOnly = true)
    public CursorResponse<PostResponse> getPublishedPosts(String cursor, int limit, Long groupId, Long currentUserId) {
        int safeLimit = Math.clamp(limit, 1, 50);
        CursorUtils.CursorData cursorData = CursorUtils.decode(cursor);

        LocalDateTime cursorCreatedAt = cursorData != null ? cursorData.createdAt() : null;
        Long cursorId = cursorData != null ? cursorData.id() : null;
        PageRequest pageRequest = PageRequest.of(0, safeLimit + 1);

        List<Post> posts = (groupId != null)
                ? postRepository.findPublishedPostsByGroupAndCursor(groupId, cursorCreatedAt, cursorId, pageRequest)
                : postRepository.findPublishedPostsByCursor(cursorCreatedAt, cursorId, pageRequest);

        return buildCursorResponse(posts, safeLimit, currentUserId);
    }

    @Override
    @Transactional(readOnly = true)
    public CursorResponse<PostResponse> getUserPosts(Long targetUserId, String cursor, int limit, Long currentUserId) {
        int safeLimit = Math.clamp(limit, 1, 50);
        CursorUtils.CursorData cursorData = CursorUtils.decode(cursor);
        boolean onlyPublished = currentUserId == null || !currentUserId.equals(targetUserId);

        List<Post> posts = postRepository.findUserPostsByCursor(
                targetUserId,
                onlyPublished,
                cursorData != null ? cursorData.createdAt() : null,
                cursorData != null ? cursorData.id() : null,
                PageRequest.of(0, safeLimit + 1)
        );

        return buildCursorResponse(posts, safeLimit, currentUserId);
    }

    @Override
    @Transactional(readOnly = true)
    public PostResponse getPostById(Long postId, Long currentUserId) {
        Post post = postRepository.findByIdWithMedia(postId)
                .orElseThrow(() -> new AppException(AppError.POST_NOT_FOUND));

        if (post.getStatus() == PostStatus.DELETED) {
            throw new AppException(AppError.POST_NOT_FOUND);
        }

        if (post.getStatus() != PostStatus.PUBLISHED) {
            boolean canView = (currentUserId != null && currentUserId.equals(post.getUser().getId()));
            if (!canView) {
                throw new AppException(AppError.POST_NOT_FOUND);
            }
        }

        boolean likedByMe = currentUserId != null
                && postLikeRepository.existsByIdPostIdAndIdUserId(postId, currentUserId);

        return postMapper.toPostResponse(post, likedByMe);
    }

    @Override
    @Transactional
    public PostResponse updatePost(Long postId, UpdatePostRequest request, Long currentUserId) {
        Post post = postRepository.findByIdWithMedia(postId)
                .orElseThrow(() -> new AppException(AppError.POST_NOT_FOUND));

        validatePostModifiable(post, currentUserId);

        post.setTitle(request.title());
        post.setContent(request.content());

        updatePostMedias(post, request.mediaUrls(), currentUserId);

        boolean likedByMe = postLikeRepository.existsByIdPostIdAndIdUserId(postId, currentUserId);
        post.setStatus(PostStatus.PENDING);
        log.info("Post updated postId={} mediaCount={}", postId, post.getMedias().size());
        return postMapper.toPostResponse(post, likedByMe);
    }

    private void validatePostModifiable(Post post, Long currentUserId) {
        if (post.getStatus() == PostStatus.DELETED) {
            throw new AppException(AppError.POST_NOT_FOUND);
        }

        if (!post.getUser().getId().equals(currentUserId)) {
            throw new AppException(AppError.POST_ACCESS_DENIED);
        }
    }

    private void updatePostMedias(Post post, List<String> requestedKeys, Long currentUserId) {
        List<PostMedia> currentMedias = post.getMedias();
        Map<String, PostMedia> existingByUrl = currentMedias.stream()
                .collect(Collectors.toMap(PostMedia::getMediaUrl, m -> m, (a, b) -> a));

        List<String> newKeys = requestedKeys != null ? requestedKeys : List.of();
        List<PostMedia> retainedOrNewMedias = new ArrayList<>();
        Set<PostMedia> keptMedias = new HashSet<>();

        for (int i = 0; i < newKeys.size(); i++) {
            String key = newKeys.get(i);
            PostMedia media = resolveOrCreatePostMedia(post, key, i, existingByUrl, keptMedias, currentUserId);
            retainedOrNewMedias.add(media);
        }

        cleanupRemovedMedias(currentMedias, keptMedias);
        syncCurrentMedias(currentMedias, retainedOrNewMedias);
    }

    private PostMedia resolveOrCreatePostMedia(Post post, String key, int order,
                                               Map<String, PostMedia> existingByUrl,
                                               Set<PostMedia> keptMedias,
                                               Long currentUserId) {
        if (FileKey.isInZone(key, FileKey.UPLOADS_PREFIX)) {
            PostMedia existing = existingByUrl.get(key);
            if (existing == null) {
                throw new AppException(AppError.INVALID_REQUEST);
            }
            existing.setOrder(order);
            keptMedias.add(existing);
            return existing;
        }

        return createNewPostMedia(post, key, order, currentUserId);
    }

    private PostMedia createNewPostMedia(Post post, String key, int order, Long currentUserId) {
        requireOwned(key, currentUserId);
        String uploadsKey = requireMediaKind(key, MediaKind.IMAGE, MediaKind.VIDEO);
        MediaKind mediaKind = FileKey.mediaKindOf(key);
        MediaType mediaType = MediaType.valueOf(mediaKind.name());

        PostMedia newMedia = PostMedia.builder()
                .post(post)
                .mediaType(mediaType)
                .mediaUrl(uploadsKey)
                .order(order)
                .build();

        publisher.publishEvent(new FileAttachedEvent(key, uploadsKey));
        return newMedia;
    }

    private void cleanupRemovedMedias(List<PostMedia> currentMedias, Set<PostMedia> keptMedias) {
        List<String> deletedUrls = new ArrayList<>();
        List<PostMedia> toRemove = new ArrayList<>();
        for (PostMedia existing : currentMedias) {
            if (!keptMedias.contains(existing)) {
                toRemove.add(existing);
                deletedUrls.add(existing.getMediaUrl());
            }
        }

        currentMedias.removeAll(toRemove);

        if (!deletedUrls.isEmpty()) {
            publisher.publishEvent(new FileDeletedEvent(deletedUrls));
        }
    }

    private void syncCurrentMedias(List<PostMedia> currentMedias, List<PostMedia> retainedOrNewMedias) {
        for (PostMedia m : retainedOrNewMedias) {
            if (!currentMedias.contains(m)) {
                currentMedias.add(m);
            }
        }
    }

    @Override
    @Transactional
    public void deletePost(Long postId, Long currentUserId) {
        Post post = postRepository.findById(postId)
                .orElseThrow(() -> new AppException(AppError.POST_NOT_FOUND));

        if (!post.getUser().getId().equals(currentUserId)) {
            throw new AppException(AppError.POST_ACCESS_DENIED);
        }

        if (post.getStatus() == PostStatus.DELETED) {
            throw new AppException(AppError.POST_NOT_FOUND);
        }

        // Xóa mềm: cập nhật trạng thái sang DELETED
        post.setStatus(PostStatus.DELETED);
        log.info("Post deleted postId={}", postId);
    }

    @Override
    @Transactional
    public void likePost(Long postId, Long currentUserId) {
        Post post = postRepository.findById(postId)
                .orElseThrow(() -> new AppException(AppError.POST_NOT_FOUND));

        if (post.getStatus() != PostStatus.PUBLISHED) {
            throw new AppException(AppError.POST_NOT_PUBLISHED);
        }

        if (postLikeRepository.existsByIdPostIdAndIdUserId(postId, currentUserId)) {
            throw new AppException(AppError.POST_ALREADY_LIKED);
        }

        User user = userRepository.findById(currentUserId)
                .orElseThrow(() -> new AppException(AppError.USER_NOT_FOUND));

        PostLike postLike = PostLike.builder()
                .id(new PostLikeId(postId, currentUserId))
                .post(post)
                .user(user)
                .build();

        postLikeRepository.save(postLike);
        postRepository.updateLikeCount(postId, 1);

        if (!post.getUser().getId().equals(currentUserId)) {
            publisher.publishEvent(NotificationEvent.postLiked(
                    post.getUser().getId(),
                    postId,
                    user.getUsername()
            ));
        }

        log.info("Post liked postId={}", postId);
    }

    @Override
    @Transactional
    public void unlikePost(Long postId, Long currentUserId) {
        Post post = postRepository.findById(postId)
                .orElseThrow(() -> new AppException(AppError.POST_NOT_FOUND));

        if (post.getStatus() == PostStatus.DELETED) {
            throw new AppException(AppError.POST_NOT_FOUND);
        }

        if (!postLikeRepository.existsByIdPostIdAndIdUserId(postId, currentUserId)) {
            throw new AppException(AppError.POST_NOT_LIKED);
        }

        postLikeRepository.deleteByIdPostIdAndIdUserId(postId, currentUserId);
        postRepository.updateLikeCount(postId, -1);
        log.info("Post unliked postId={}", postId);
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponse<AdminPostModerationResponse> searchPostsForModeration(
            AdminPostModerationSearchRequest filter,
            Pageable pageable) {
        String keyword = (filter.keyword() != null && !filter.keyword().isBlank()) ? filter.keyword().trim() : null;
        LocalDateTime createdFrom = filter.createdFrom() != null ? filter.createdFrom().atStartOfDay() : null;
        LocalDateTime createdTo = filter.createdTo() != null ? filter.createdTo().plusDays(1).atStartOfDay() : null;

        Page<Post> page = postRepository.searchForModeration(
                filter.status(),
                filter.groupId(),
                filter.userId(),
                keyword,
                createdFrom,
                createdTo,
                pageable
        );
        if (page.isEmpty()) {
            return PageResponse.of(page.map(p -> postMapper.toAdminModerationResponse(p, List.of(), null)));
        }

        List<Long> postIds = page.getContent().stream().map(Post::getId).toList();
        Map<Long, List<PostMediaResponse>> mediaByPost = postMediaRepository
                .findByPostIdInOrderByPostIdAscOrderAsc(postIds)
                .stream()
                .collect(Collectors.groupingBy(
                        m -> m.getPost().getId(),
                        Collectors.mapping(postMapper::toPostMediaResponse, Collectors.toList())
                ));

        Map<Long, PostModerationLogResponse> latestLogByPost = new java.util.HashMap<>();
        for (PostModerationLog logEntry : postModerationLogRepository.findByPostIdInWithActor(postIds)) {
            latestLogByPost.computeIfAbsent(
                    logEntry.getPost().getId(),
                    id -> postMapper.toModerationLogResponse(logEntry)
            );
        }

        Page<AdminPostModerationResponse> responsePage = page.map(p ->
                postMapper.toAdminModerationResponse(
                        p,
                        mediaByPost.getOrDefault(p.getId(), List.of()),
                        latestLogByPost.get(p.getId())
                )
        );
        return PageResponse.of(responsePage);
    }

    @Override
    @Transactional(readOnly = true)
    public AdminPostModerationDetailResponse getPostModerationDetail(Long postId) {
        Post post = postRepository.findByIdWithMedia(postId)
                .orElseThrow(() -> new AppException(AppError.POST_NOT_FOUND));

        List<PostModerationLogResponse> logs = postModerationLogRepository.findByPostIdWithActor(postId)
                .stream()
                .map(postMapper::toModerationLogResponse)
                .toList();
        return postMapper.toAdminModerationDetailResponse(post, logs);
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponse<PostModerationLogResponse> searchModerationLogs(
            AdminModerationLogFilterRequest filter,
            Pageable pageable) {
        String aiLabel = (filter.aiLabel() != null && !filter.aiLabel().isBlank()) ? filter.aiLabel().trim() : null;
        LocalDateTime createdFrom = filter.createdFrom() != null ? filter.createdFrom().atStartOfDay() : null;
        LocalDateTime createdTo = filter.createdTo() != null ? filter.createdTo().plusDays(1).atStartOfDay() : null;

        Page<PostModerationLog> page = postModerationLogRepository.searchForAdmin(
                filter.postId(),
                filter.actorType(),
                filter.action(),
                aiLabel,
                createdFrom,
                createdTo,
                pageable
        );
        return PageResponse.of(page.map(postMapper::toModerationLogResponse));
    }

    @Override
    @Transactional
    public AdminPostModerationResponse approvePostByAdmin(Long adminId, Long postId, String note) {
        return moderatePostByAdmin(
                adminId, postId, PostStatus.PUBLISHED, ModerationAction.MANUAL_APPROVE, ALLOWED_APPROVE_SOURCE_STATUSES, note);
    }

    @Override
    @Transactional
    public AdminPostModerationResponse rejectPostByAdmin(Long adminId, Long postId, String note) {
        return moderatePostByAdmin(
                adminId, postId, PostStatus.REJECTED, ModerationAction.MANUAL_REJECT, ALLOWED_REJECT_SOURCE_STATUSES, note);
    }

    private AdminPostModerationResponse moderatePostByAdmin(
            Long adminId,
            Long postId,
            PostStatus targetStatus,
            ModerationAction action,
            Collection<PostStatus> allowedSourceStatuses,
            String note) {
        int updated = postRepository.updateStatusForManualModeration(postId, targetStatus, allowedSourceStatuses);
        if (updated == 0) {
            postRepository.findStatusById(postId)
                    .filter(status -> status != PostStatus.DELETED)
                    .orElseThrow(() -> new AppException(AppError.POST_NOT_FOUND));
            throw new AppException(AppError.POST_ALREADY_MODERATED);
        }

        Post post = postRepository.findByIdWithMedia(postId)
                .orElseThrow(() -> new AppException(AppError.POST_NOT_FOUND));
        User admin = userRepository.findById(adminId)
                .orElseThrow(() -> new AppException(AppError.USER_NOT_FOUND));

        PostModerationLog logEntry = PostModerationLog.builder()
                .post(post)
                .actorType(ModerationActorType.ADMIN)
                .actor(admin)
                .action(action)
                .note(note)
                .build();
        PostModerationLog savedLog = postModerationLogRepository.save(logEntry);

        publisher.publishEvent(new PostModeratedEvent(postId, post.getUser().getId(), action));
        log.info("Post manually moderated postId={} action={} byAdminId={}", postId, action, adminId);

        return postMapper.toAdminModerationResponse(
                post,
                postMapper.toPostMediaResponseList(post.getMedias()),
                postMapper.toModerationLogResponse(savedLog)
        );
    }

    private CursorResponse<PostResponse> buildCursorResponse(List<Post> posts, int limit, Long currentUserId) {
        Set<Long> likedPostIds = Set.of();
        if (currentUserId != null && !posts.isEmpty()) {
            List<Long> postIds = posts.stream().map(Post::getId).toList();
            likedPostIds = postLikeRepository.findLikedPostIds(currentUserId, postIds);
        }

        final Set<Long> finalLikedPostIds = likedPostIds;
        List<PostResponse> responses = posts.stream()
                .map(p -> postMapper.toPostResponse(p, finalLikedPostIds.contains(p.getId())))
                .toList();

        return CursorResponse.of(responses, limit, p -> CursorUtils.encode(p.createdAt(), p.id()));
    }

    private String requireMediaKind(String verifiedKey, MediaKind... allowed) {
        MediaKind actual = FileKey.mediaKindOf(verifiedKey);
        if (actual == null || !List.of(allowed).contains(actual)) {
            throw new AppException(AppError.INVALID_FILE_TYPE);
        }
        return FileKey.toUploads(verifiedKey);
    }

    private void requireOwned(String key, Long userId) {
        if (!FileKey.isOwnedBy(key, userId)) {
            throw new AppException(AppError.FILE_ACCESS_DENIED);
        }
    }
}
