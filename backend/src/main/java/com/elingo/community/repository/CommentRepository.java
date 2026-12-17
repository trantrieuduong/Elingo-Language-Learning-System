package com.elingo.community.repository;

import com.elingo.community.dto.projection.DateCountProjection;
import com.elingo.community.entity.Comment;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface CommentRepository extends JpaRepository<Comment, Long> {

    @EntityGraph(attributePaths = {"user"})
    Page<Comment> findByPostIdAndParentCommentIsNull(Long postId, Pageable pageable);

    @EntityGraph(attributePaths = {"user"})
    Page<Comment> findByParentCommentId(Long parentCommentId, Pageable pageable);

    long countByParentCommentId(Long parentCommentId);

    @Query("SELECT c.parentComment.id, COUNT(c) FROM Comment c WHERE c.parentComment.id IN :parentIds GROUP BY c.parentComment.id")
    List<Object[]> countRepliesByParentCommentIds(@Param("parentIds") Collection<Long> parentIds);

    @Modifying
    @Query("UPDATE Comment c SET c.likeCount = CASE WHEN (c.likeCount + :delta) < 0 THEN 0 ELSE (c.likeCount + :delta) END WHERE c.id = :commentId")
    int updateLikeCount(@Param("commentId") Long commentId, @Param("delta") int delta);

    @Query("SELECT c.imageUrl FROM Comment c WHERE c.post.id = :postId AND c.imageUrl IS NOT NULL")
    List<String> findAllImageUrlsByPostId(@Param("postId") Long postId);

    @Query("SELECT c.imageUrl FROM Comment c WHERE (c.id = :commentId OR c.parentComment.id = :commentId) AND c.imageUrl IS NOT NULL")
    List<String> findImageUrlsByCommentOrReplies(@Param("commentId") Long commentId);

    @Query("SELECT COUNT(c) FROM Comment c WHERE c.id = :commentId OR c.parentComment.id = :commentId")
    long countByCommentOrReplies(@Param("commentId") Long commentId);

    @Query("""
    select c.user.id from Comment c
    join c.post p
    where c.id = :commentId
      and p.status = com.elingo.community.entity.PostStatus.PUBLISHED
    """)
    Optional<Long> findVisibleCommentOwnerId(@Param("commentId") Long commentId);

    @Query(value = """
            SELECT DATE_FORMAT(created_at, '%Y-%m-%d') AS dateKey, COUNT(*) AS countVal
            FROM comments
            WHERE created_at >= :from AND created_at < :to
            GROUP BY dateKey
            ORDER BY dateKey ASC
            """, nativeQuery = true)
    List<DateCountProjection> countCommentsByDay(
            @Param("from") LocalDateTime from,
            @Param("to") LocalDateTime to
    );

    @Query(value = """
            SELECT c FROM Comment c
            JOIN FETCH c.user u
            JOIN FETCH c.post p
            LEFT JOIN FETCH c.parentComment pc
            WHERE (:postId IS NULL OR p.id = :postId)
              AND (:userId IS NULL OR u.id = :userId)
              AND (:parentCommentId IS NULL OR pc.id = :parentCommentId)
              AND (:keyword IS NULL OR LOWER(c.content) LIKE LOWER(CONCAT('%', :keyword, '%')))
            """,
            countQuery = """
            SELECT COUNT(c) FROM Comment c
            WHERE (:postId IS NULL OR c.post.id = :postId)
              AND (:userId IS NULL OR c.user.id = :userId)
              AND (:parentCommentId IS NULL OR c.parentComment.id = :parentCommentId)
              AND (:keyword IS NULL OR LOWER(c.content) LIKE LOWER(CONCAT('%', :keyword, '%')))
            """)
    Page<Comment> searchForAdmin(
            @Param("postId") Long postId,
            @Param("userId") Long userId,
            @Param("parentCommentId") Long parentCommentId,
            @Param("keyword") String keyword,
            Pageable pageable
    );

    @Query("""
            SELECT c FROM Comment c
            JOIN FETCH c.user
            JOIN FETCH c.post p
            JOIN FETCH p.user
            JOIN FETCH p.group
            LEFT JOIN FETCH c.parentComment pc
            LEFT JOIN FETCH pc.user
            WHERE c.id = :commentId
            """)
    Optional<Comment> findByIdWithDetailsForAdmin(@Param("commentId") Long commentId);

    @Query(value = """
            SELECT c FROM Comment c
            JOIN FETCH c.user
            JOIN FETCH c.post
            JOIN FETCH c.parentComment
            WHERE c.parentComment.id = :parentCommentId
            """,
            countQuery = """
            SELECT COUNT(c) FROM Comment c
            WHERE c.parentComment.id = :parentCommentId
            """)
    Page<Comment> findByParentCommentIdForAdmin(@Param("parentCommentId") Long parentCommentId, Pageable pageable);
}
