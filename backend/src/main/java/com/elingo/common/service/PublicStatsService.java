package com.elingo.common.service;

import com.elingo.common.dto.PublicStatsResponse;
import com.elingo.learning.lesson.entity.LessonStatus;
import com.elingo.learning.lesson.repository.LessonRepository;
import com.elingo.user.repository.UserRepository;
import com.elingo.vocabulary.entity.DeckStatus;
import com.elingo.vocabulary.repository.DeckRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class PublicStatsService {

    private final UserRepository userRepository;
    private final LessonRepository lessonRepository;
    private final DeckRepository deckRepository;

    @Transactional(readOnly = true)
    public PublicStatsResponse getPublicStats() {
        return new PublicStatsResponse(
                userRepository.count(),
                lessonRepository.countByStatus(LessonStatus.PUBLISHED),
                deckRepository.countByStatus(DeckStatus.PUBLISHED)
        );
    }
}
