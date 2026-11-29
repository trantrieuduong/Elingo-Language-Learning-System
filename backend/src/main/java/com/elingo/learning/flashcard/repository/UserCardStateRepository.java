package com.elingo.learning.flashcard.repository;

import com.elingo.learning.flashcard.entity.UserCardState;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface UserCardStateRepository extends JpaRepository<UserCardState, Long> {
    interface CardStateView {
        Long getCardId();
        Short getSrsLastGrade();
        Boolean getFlagsStarred();
        Boolean getFlagsHidden();
    }

    interface LearnedCount {
        Long getRefId();
        Long getLearnedCount();
    }

    interface FlashcardProgressStats {
        long getMasteredCards();
        long getDueCards();
        long getStarredCards();
    }

    @Query("""
            select s from UserCardState s
            join fetch s.card c
            where s.user.id = :userId
              and s.flagsHidden = false
              and s.srsNextReviewAt is not null and s.srsNextReviewAt <= :now
            order by s.srsNextReviewAt asc
            """)
    List<UserCardState> findDue(@Param("userId") Long userId,
                                @Param("now") LocalDateTime now,
                                Pageable pageable);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            select s from UserCardState s
            where s.user.id = :userId and s.card.id = :cardId
            """)
    Optional<UserCardState> findForUpdate(@Param("userId") Long userId,
                                          @Param("cardId") Long cardId);

    @Query("""
    select s.card.id as cardId, s.srsLastGrade as srsLastGrade,
           s.flagsStarred as flagsStarred, s.flagsHidden as flagsHidden
    from UserCardState s
    where s.user.id = :userId and s.card.id in :cardIds
    """)
    List<CardStateView> findStateViews(@Param("userId") Long userId,
                                       @Param("cardIds") Collection<Long> cardIds);

    @Query("""
    select c.deck.id as refId, count(s.id) as learnedCount
    from UserCardState s join s.card c
    where s.user.id = :userId
      and (s.srsNextReviewAt is not null or s.flagsHidden = true)
      and c.deck.id in :deckIds
    group by c.deck.id
    """) // idx_due_review
    List<LearnedCount> countLearnedByDecks(@Param("userId") Long userId,
                                           @Param("deckIds") Collection<Long> deckIds);

    @Query("""
    select c.topic.id as refId, count(s.id) as learnedCount
    from UserCardState s join s.card c
    where s.user.id = :userId
      and (s.srsNextReviewAt is not null or s.flagsHidden = true)
      and c.topic.id in :topicIds
    group by c.topic.id
    """)
    List<LearnedCount> countLearnedByTopics(@Param("userId") Long userId,
                                            @Param("topicIds") Collection<Long> topicIds);

    @Query("""
    select count(s.id)
    from UserCardState s
    where s.user.id = :userId
      and (s.srsNextReviewAt is not null or s.flagsHidden = true)
    """)
    long countLearnedCardsByUserId(@Param("userId") Long userId);

    @Query("""
    select
      coalesce(sum(case when s.flagsHidden = true then 1 else 0 end), 0) as masteredCards,
      coalesce(sum(case when s.flagsHidden = false and s.srsNextReviewAt is not null and s.srsNextReviewAt <= :now then 1 else 0 end), 0) as dueCards,
      coalesce(sum(case when s.flagsStarred = true then 1 else 0 end), 0) as starredCards
    from UserCardState s
    where s.user.id = :userId
    """)
    FlashcardProgressStats getFlashcardProgressStats(@Param("userId") Long userId,
                                                     @Param("now") LocalDateTime now);

    @Query(value = """
            select s from UserCardState s
            join fetch s.card c
            join c.deck d
            where s.user.id = :userId
              and s.flagsStarred = true
              and c.topic is not null
              and (d.status = com.elingo.vocabulary.entity.DeckStatus.PUBLISHED
                   or (d.ownerType = com.elingo.vocabulary.entity.OwnerType.USER and d.owner.id = :userId))
              and (d.isPremium = false or :hasPremium = true)
              and (:keywordPattern is null
                   or lower(c.term) like :keywordPattern
                   or lower(coalesce(c.translation, '')) like :keywordPattern)
            """,
            countQuery = """
            select count(s) from UserCardState s
            join s.card c
            join c.deck d
            where s.user.id = :userId
              and s.flagsStarred = true
              and c.topic is not null
              and (d.status = com.elingo.vocabulary.entity.DeckStatus.PUBLISHED
                   or (d.ownerType = com.elingo.vocabulary.entity.OwnerType.USER and d.owner.id = :userId))
              and (d.isPremium = false or :hasPremium = true)
              and (:keywordPattern is null
                   or lower(c.term) like :keywordPattern
                   or lower(coalesce(c.translation, '')) like :keywordPattern)
            """)
    Page<UserCardState> findAllStarred(@Param("userId") Long userId,
                                       @Param("hasPremium") boolean hasPremium,
                                       @Param("keywordPattern") String keywordPattern,
                                       Pageable pageable);

    @Query(value = """
            select s from UserCardState s
            join fetch s.card c
            join c.deck d
            where s.user.id = :userId
              and s.flagsHidden = true
              and c.topic is not null
              and (d.status = com.elingo.vocabulary.entity.DeckStatus.PUBLISHED
                   or (d.ownerType = com.elingo.vocabulary.entity.OwnerType.USER and d.owner.id = :userId))
              and (d.isPremium = false or :hasPremium = true)
              and (:keywordPattern is null
                   or lower(c.term) like :keywordPattern
                   or lower(coalesce(c.translation, '')) like :keywordPattern)
            """,
            countQuery = """
            select count(s) from UserCardState s
            join s.card c
            join c.deck d
            where s.user.id = :userId
              and s.flagsHidden = true
              and c.topic is not null
              and (d.status = com.elingo.vocabulary.entity.DeckStatus.PUBLISHED
                   or (d.ownerType = com.elingo.vocabulary.entity.OwnerType.USER and d.owner.id = :userId))
              and (d.isPremium = false or :hasPremium = true)
              and (:keywordPattern is null
                   or lower(c.term) like :keywordPattern
                   or lower(coalesce(c.translation, '')) like :keywordPattern)
            """)
    Page<UserCardState> findAllHidden(@Param("userId") Long userId,
                                      @Param("hasPremium") boolean hasPremium,
                                      @Param("keywordPattern") String keywordPattern,
                                      Pageable pageable);
}
