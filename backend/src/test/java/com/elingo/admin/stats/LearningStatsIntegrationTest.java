package com.elingo.admin.stats;

import com.elingo.BaseIntegrationTest;
import com.elingo.admin.stats.dto.response.LearningStatsResponses;
import com.elingo.auth.service.JwtService;
import com.elingo.common.service.RedisService;
import com.elingo.learning.flashcard.entity.UserCardState;
import com.elingo.learning.flashcard.repository.UserCardStateRepository;
import com.elingo.learning.lesson.entity.Lesson;
import com.elingo.learning.lesson.entity.LessonStatus;
import com.elingo.learning.lesson.entity.ProgressStatus;
import com.elingo.learning.lesson.entity.UserLessonProgress;
import com.elingo.learning.lesson.repository.LessonRepository;
import com.elingo.learning.lesson.repository.UserLessonProgressRepository;
import com.elingo.user.entity.Role;
import com.elingo.user.entity.User;
import com.elingo.user.repository.UserRepository;
import com.elingo.vocabulary.entity.Card;
import com.elingo.vocabulary.entity.Deck;
import com.elingo.vocabulary.entity.DeckStatus;
import com.elingo.vocabulary.entity.OwnerType;
import com.elingo.vocabulary.entity.Topic;
import com.elingo.vocabulary.repository.CardRepository;
import com.elingo.vocabulary.repository.DeckRepository;
import com.elingo.vocabulary.repository.TopicRepository;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import tools.jackson.databind.ObjectMapper;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.hasSize;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

public class LearningStatsIntegrationTest extends BaseIntegrationTest {

    private static final String BASE_URL = "/admin/stats/learning";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private RedisService redisService;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private DeckRepository deckRepository;

    @Autowired
    private TopicRepository topicRepository;

    @Autowired
    private CardRepository cardRepository;

    @Autowired
    private UserCardStateRepository userCardStateRepository;

    @Autowired
    private LessonRepository lessonRepository;

    @Autowired
    private UserLessonProgressRepository userLessonProgressRepository;

    @Autowired
    private JwtService jwtService;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private EntityManager entityManager;

    private User adminUser;
    private String adminToken;

    private User learner1;
    private User learner2;
    private String userToken;

    @BeforeEach
    void setUp() {
        Mockito.reset(redisService);

        adminUser = persistUser("admin_learn_stats", "admin_learn_stats@elingo.test", Role.ADMIN);
        adminToken = jwtService.generateAccessToken(adminUser.getId().toString(), adminUser.getRole().name());

        learner1 = persistUser("learner_stats_1", "learner_stats_1@elingo.test", Role.USER);
        learner2 = persistUser("learner_stats_2", "learner_stats_2@elingo.test", Role.USER);
        userToken = jwtService.generateAccessToken(learner1.getId().toString(), learner1.getRole().name());
    }

    private User persistUser(String username, String email, Role role) {
        return userRepository.save(User.builder()
                .username(username)
                .email(email)
                .passwordHash(passwordEncoder.encode("Password123@"))
                .fullName(username)
                .role(role)
                .isVerified(true)
                .isActive(true)
                .build());
    }

    private Deck persistDeck(String title, String slug, DeckStatus status, OwnerType ownerType,
                           User owner, boolean isPremium) {
        return deckRepository.save(Deck.builder()
                .title(title)
                .slug(slug)
                .status(status)
                .ownerType(ownerType)
                .owner(owner)
                .isPremium(isPremium)
                .build());
    }

    private Card persistCardInDeck(Deck deck, String term) {
        Topic topic = topicRepository.save(Topic.builder()
                .deck(deck)
                .name("Topic " + term)
                .slug("topic-" + term + "-" + deck.getId())
                .order(1)
                .build());
        return cardRepository.save(Card.builder()
                .deck(deck)
                .topic(topic)
                .term(term)
                .translation("nghia " + term)
                .order(1)
                .build());
    }

    private Lesson persistLesson(String title, String slug, LessonStatus status, boolean isPremium) {
        return lessonRepository.save(Lesson.builder()
                .title(title)
                .slug(slug)
                .status(status)
                .isPremium(isPremium)
                .sourceUrl("https://www.youtube.com/watch?v=dQw4w9WgXcQ")
                .build());
    }

    /**
     * Luồng query DB thật của /activity dùng native SQL DATE_FORMAT (MySQL),
     * nên trên H2 chỉ kiểm chứng tầng Security, Validation và Redis cache hit.
     */
    @Nested
    @DisplayName("getLearningActivity")
    class GetLearningActivityTests {

        @Test
        @DisplayName("Get learning activity: Success - returns cached payload on Redis hit")
        void testGetLearningActivity_Success_RedisCacheHit() throws Exception {
            LocalDate today = LocalDate.now();
            String cacheKey = String.format("admin:stats:learning:activity:from=%s&to=%s&granularity=DAY", today, today);
            LearningStatsResponses.LearningActivityResponse cached = new LearningStatsResponses.LearningActivityResponse(
                    new LearningStatsResponses.ActivitySourceTotals(10L, 5L, 3L, 2L, 4L, 24L),
                    List.of(new LearningStatsResponses.LearningActivityPoint(today, 10L, 5L, 3L, 2L, 4L, 24L)),
                    LocalDateTime.now()
            );
            when(redisService.get(cacheKey)).thenReturn(objectMapper.writeValueAsString(cached));

            mockMvc.perform(get(BASE_URL + "/activity")
                            .param("from", today.toString())
                            .param("to", today.toString())
                            .param("granularity", "DAY")
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.totals.grandTotal").value(24));
        }

        @Test
        @DisplayName("Get learning activity: Fail - invalid date range returns 400 INVALID_DATE_RANGE")
        void testGetLearningActivity_Fail_InvalidDateRange() throws Exception {
            LocalDate today = LocalDate.now();
            mockMvc.perform(get(BASE_URL + "/activity")
                            .param("from", today.toString())
                            .param("to", today.minusDays(1).toString())
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.errors[0].code").value("INVALID_DATE_RANGE"));
        }

        @Test
        @DisplayName("Get learning activity: Fail - regular USER returns 403 UNAUTHORIZED")
        void testGetLearningActivity_Fail_ForbiddenForRegularUser() throws Exception {
            mockMvc.perform(get(BASE_URL + "/activity")
                            .header("Authorization", "Bearer " + userToken))
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.errors[0].code").value("UNAUTHORIZED"));
        }
    }

    @Nested
    @DisplayName("getDeckStats")
    class GetDeckStatsTests {

        @Test
        @DisplayName("Get deck stats: Success - computes distributions and top system/user decks by unique learners")
        void testGetDeckStats_Success() throws Exception {
            Deck sysPopular = persistDeck("System Popular", "sys-popular", DeckStatus.PUBLISHED, OwnerType.SYSTEM, null, false);
            Deck sysLess = persistDeck("System Less", "sys-less", DeckStatus.DRAFT, OwnerType.SYSTEM, null, true);
            Deck userPopular = persistDeck("User Popular", "user-popular", DeckStatus.PUBLISHED, OwnerType.USER, learner1, false);

            Card sysCard = persistCardInDeck(sysPopular, "hello");
            Card userCard = persistCardInDeck(userPopular, "world");

            // 2 unique learners on sysPopular
            userCardStateRepository.save(UserCardState.builder().user(learner1).card(sysCard).build());
            userCardStateRepository.save(UserCardState.builder().user(learner2).card(sysCard).build());
            // 1 unique learner on userPopular
            userCardStateRepository.save(UserCardState.builder().user(learner2).card(userCard).build());

            entityManager.flush();
            entityManager.clear();

            mockMvc.perform(get(BASE_URL + "/decks")
                            .param("limit", "1")
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.totalDecks").value(3))
                    .andExpect(jsonPath("$.data.byStatus[*].category", hasItem("PUBLISHED")))
                    .andExpect(jsonPath("$.data.byOwnerType[*].category", hasItem("SYSTEM")))
                    .andExpect(jsonPath("$.data.byPremium[*].category", hasItem("FREE")))
                    .andExpect(jsonPath("$.data.topSystemDecks", hasSize(1)))
                    .andExpect(jsonPath("$.data.topSystemDecks[0].deckId").value(sysPopular.getId()))
                    .andExpect(jsonPath("$.data.topSystemDecks[0].learnerCount").value(2))
                    .andExpect(jsonPath("$.data.topUserDecks", hasSize(1)))
                    .andExpect(jsonPath("$.data.topUserDecks[0].deckId").value(userPopular.getId()))
                    .andExpect(jsonPath("$.data.topUserDecks[0].learnerCount").value(1));

            verify(redisService).save(eq("admin:stats:learning:decks:limit=1"), anyString(), anyLong());
        }

        @Test
        @DisplayName("Get deck stats: Success - clamps non-positive limit to 1")
        void testGetDeckStats_Success_ClampsLimit() throws Exception {
            persistDeck("Deck 1", "deck-clamp-1", DeckStatus.PUBLISHED, OwnerType.SYSTEM, null, false);
            persistDeck("Deck 2", "deck-clamp-2", DeckStatus.PUBLISHED, OwnerType.SYSTEM, null, false);

            mockMvc.perform(get(BASE_URL + "/decks")
                            .param("limit", "0")
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.topSystemDecks", hasSize(1)));

            verify(redisService).save(eq("admin:stats:learning:decks:limit=1"), anyString(), anyLong());
        }

        @Test
        @DisplayName("Get deck stats: Fail - regular USER returns 403 UNAUTHORIZED")
        void testGetDeckStats_Fail_ForbiddenForRegularUser() throws Exception {
            mockMvc.perform(get(BASE_URL + "/decks")
                            .header("Authorization", "Bearer " + userToken))
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.errors[0].code").value("UNAUTHORIZED"));
        }
    }

    @Nested
    @DisplayName("getLessonStats")
    class GetLessonStatsTests {

        @Test
        @DisplayName("Get lesson stats: Success - computes status/premium distributions and top lessons by learners")
        void testGetLessonStats_Success() throws Exception {
            Lesson topLesson = persistLesson("Coffee Shop", "coffee-shop", LessonStatus.PUBLISHED, false);
            Lesson draftLesson = persistLesson("Airport Check-in", "airport-checkin", LessonStatus.DRAFT, true);

            userLessonProgressRepository.save(UserLessonProgress.builder()
                    .lesson(topLesson)
                    .user(learner1)
                    .dictationStatus(ProgressStatus.COMPLETED)
                    .build());
            userLessonProgressRepository.save(UserLessonProgress.builder()
                    .lesson(topLesson)
                    .user(learner2)
                    .shadowingStatus(ProgressStatus.IN_PROGRESS)
                    .build());
            userLessonProgressRepository.save(UserLessonProgress.builder()
                    .lesson(draftLesson)
                    .user(learner1)
                    .dictationStatus(ProgressStatus.NOT_STARTED)
                    .build());

            entityManager.flush();
            entityManager.clear();

            mockMvc.perform(get(BASE_URL + "/lessons")
                            .param("limit", "1")
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.totalLessons").value(2))
                    .andExpect(jsonPath("$.data.byStatus", hasSize(2)))
                    .andExpect(jsonPath("$.data.byPremium", hasSize(2)))
                    .andExpect(jsonPath("$.data.topLessons", hasSize(1)))
                    .andExpect(jsonPath("$.data.topLessons[0].lessonId").value(topLesson.getId()))
                    .andExpect(jsonPath("$.data.topLessons[0].learnerCount").value(2));

            verify(redisService).save(eq("admin:stats:learning:lessons:limit=1"), anyString(), anyLong());
        }

        @Test
        @DisplayName("Get lesson stats: Success - returns cached payload on Redis hit")
        void testGetLessonStats_Success_RedisCacheHit() throws Exception {
            LearningStatsResponses.LessonStatsResponse cached = new LearningStatsResponses.LessonStatsResponse(
                    42L, List.of(), List.of(), List.of(), LocalDateTime.now()
            );
            when(redisService.get("admin:stats:learning:lessons:limit=10"))
                    .thenReturn(objectMapper.writeValueAsString(cached));

            mockMvc.perform(get(BASE_URL + "/lessons")
                            .header("Authorization", "Bearer " + adminToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.totalLessons").value(42));
        }

        @Test
        @DisplayName("Get lesson stats: Fail - unauthenticated returns 403")
        void testGetLessonStats_Fail_Unauthenticated() throws Exception {
            mockMvc.perform(get(BASE_URL + "/lessons"))
                    .andExpect(status().isForbidden());
        }
    }
}
