package com.elingo.learning.lesson;

import com.elingo.BaseIntegrationTest;
import com.elingo.auth.service.JwtService;
import com.elingo.learning.lesson.entity.Lesson;
import com.elingo.learning.lesson.entity.LessonSegment;
import com.elingo.learning.lesson.entity.LessonStatus;
import com.elingo.learning.lesson.repository.LessonRepository;
import com.elingo.learning.lesson.repository.LessonSegmentRepository;
import com.elingo.premium.entity.PremiumPlan;
import com.elingo.premium.entity.SubscriptionStatus;
import com.elingo.premium.entity.UserSubscription;
import com.elingo.premium.repository.PremiumPlanRepository;
import com.elingo.premium.repository.UserSubscriptionRepository;
import com.elingo.user.entity.Role;
import com.elingo.user.entity.User;
import com.elingo.user.repository.UserRepository;
import com.elingo.vocabulary.entity.CefrLevel;
import com.elingo.vocabulary.entity.Tag;
import com.elingo.vocabulary.repository.CefrLevelRepository;
import com.elingo.vocabulary.repository.TagRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Set;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

public class LessonIntegrationTest extends BaseIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private LessonRepository lessonRepository;

    @Autowired
    private LessonSegmentRepository lessonSegmentRepository;

    @Autowired
    private TagRepository tagRepository;

    @Autowired
    private CefrLevelRepository cefrLevelRepository;

    @Autowired
    private PremiumPlanRepository premiumPlanRepository;

    @Autowired
    private UserSubscriptionRepository userSubscriptionRepository;

    @Autowired
    private JwtService jwtService;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private String userToken;
    private String premiumToken;

    @BeforeEach
    void setUp() {
        User regularUser = userRepository.save(User.builder()
                .username("lesson_learner")
                .email("lesson_learner@elingo.test")
                .passwordHash(passwordEncoder.encode("Password123@"))
                .fullName("Lesson Learner")
                .role(Role.USER)
                .isActive(true)
                .isVerified(true)
                .build());
        userToken = jwtService.generateAccessToken(regularUser.getId().toString(), regularUser.getRole().name());

        User premiumUser = userRepository.save(User.builder()
                .username("premium_learner")
                .email("premium_learner@elingo.test")
                .passwordHash(passwordEncoder.encode("Password123@"))
                .fullName("Premium Learner")
                .role(Role.USER)
                .isActive(true)
                .isVerified(true)
                .build());
        premiumToken = jwtService.generateAccessToken(premiumUser.getId().toString(), premiumUser.getRole().name());

        PremiumPlan plan = premiumPlanRepository.save(PremiumPlan.builder()
                .name("Monthly Pro")
                .price(new BigDecimal("99000.00"))
                .currency("VND")
                .durationDays(30)
                .isActive(true)
                .build());
        userSubscriptionRepository.save(UserSubscription.builder()
                .user(premiumUser)
                .plan(plan)
                .status(SubscriptionStatus.ACTIVE)
                .startAt(LocalDateTime.now().minusDays(1))
                .endAt(LocalDateTime.now().plusDays(29))
                .build());
    }

    private Lesson persistLesson(String title, String slug, LessonStatus status, boolean isPremium,
                                 Set<Tag> tags, Set<CefrLevel> cefrLevels) {
        return lessonRepository.save(Lesson.builder()
                .title(title)
                .slug(slug)
                .description("Lesson description for " + title)
                .isPremium(isPremium)
                .status(status)
                .publishedAt(status == LessonStatus.PUBLISHED ? LocalDateTime.now() : null)
                .durationMs(180000)
                .sourceUrl("https://www.youtube.com/watch?v=dQw4w9WgXcQ")
                .tags(tags)
                .cefrLevels(cefrLevels)
                .build());
    }

    private LessonSegment persistSegment(Lesson lesson, int startMs, int endMs, String original, String normalized) {
        return lessonSegmentRepository.save(LessonSegment.builder()
                .lesson(lesson)
                .startMs(startMs)
                .endMs(endMs)
                .transcriptOriginal(original)
                .transcriptNormalized(normalized)
                .translation("Vietnamese translation")
                .build());
    }

    @Nested
    @DisplayName("GET /lessons - Listing and Detail")
    class LessonReadTests {

        @Test
        @DisplayName("List published lessons: Public access filters out DRAFT and ARCHIVED")
        void testGetPublishedLessons_PublicAndFiltered() throws Exception {
            Tag travelTag = tagRepository.save(Tag.builder().label("Travel").build());
            CefrLevel b1Level = cefrLevelRepository.save(CefrLevel.builder().label("B1").build());

            persistLesson("Airport Check-in", "airport-check-in", LessonStatus.PUBLISHED, false,
                    Set.of(travelTag), Set.of(b1Level));
            persistLesson("Hidden Draft", "hidden-draft", LessonStatus.DRAFT, false, Set.of(), Set.of());
            persistLesson("Old Archived", "old-archived", LessonStatus.ARCHIVED, false, Set.of(), Set.of());

            mockMvc.perform(get("/lessons")
                            .param("keyword", "Airport")
                            .param("tagIds", travelTag.getId().toString())
                            .param("cefrLevelIds", b1Level.getId().toString())
                            .param("page", "1"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.page").value(1))
                    .andExpect(jsonPath("$.data.content", hasSize(1)))
                    .andExpect(jsonPath("$.data.content[0].title").value("Airport Check-in"));
        }

        @Test
        @DisplayName("Get lesson by ID and slug: Success for PUBLISHED, 404 for DRAFT")
        void testGetLessonByIdAndSlug() throws Exception {
            Lesson published = persistLesson("Coffee Order", "coffee-order", LessonStatus.PUBLISHED, false, Set.of(), Set.of());
            Lesson draft = persistLesson("Draft Lesson", "draft-lesson", LessonStatus.DRAFT, false, Set.of(), Set.of());

            mockMvc.perform(get("/lessons/{lessonId}", published.getId())
                            .header("Authorization", "Bearer " + userToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.slug").value("coffee-order"));

            mockMvc.perform(get("/lessons/slug/{slug}", "coffee-order")
                            .header("Authorization", "Bearer " + userToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.id").value(published.getId()));

            mockMvc.perform(get("/lessons/{lessonId}", draft.getId())
                            .header("Authorization", "Bearer " + userToken))
                    .andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("LESSON_NOT_FOUND"));
        }

        @Test
        @DisplayName("Get premium lesson: 403 PREMIUM_REQUIRED for regular user, 200 for premium user")
        void testGetPremiumLesson_AccessControl() throws Exception {
            Lesson premiumLesson = persistLesson("Business Negotiation", "business-negotiation",
                    LessonStatus.PUBLISHED, true, Set.of(), Set.of());

            mockMvc.perform(get("/lessons/{lessonId}", premiumLesson.getId())
                            .header("Authorization", "Bearer " + userToken))
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("PREMIUM_REQUIRED"));

            mockMvc.perform(get("/lessons/{lessonId}", premiumLesson.getId())
                            .header("Authorization", "Bearer " + premiumToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.isPremium").value(true));
        }

        @Test
        @DisplayName("Get segments by lesson ID and slug: Ordered by startMs ascending")
        void testGetSegments_OrderedByStartMs() throws Exception {
            Lesson lesson = persistLesson("Ordered Lesson", "ordered-lesson", LessonStatus.PUBLISHED, false, Set.of(), Set.of());
            persistSegment(lesson, 5000, 9000, "Second line", "second line");
            persistSegment(lesson, 1000, 4000, "First line", "first line");

            mockMvc.perform(get("/lessons/{lessonId}/segments", lesson.getId())
                            .header("Authorization", "Bearer " + userToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data", hasSize(2)))
                    .andExpect(jsonPath("$.data[0].startMs").value(1000))
                    .andExpect(jsonPath("$.data[1].startMs").value(5000));

            mockMvc.perform(get("/lessons/slug/{slug}/segments", "ordered-lesson")
                            .header("Authorization", "Bearer " + userToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data", hasSize(2)));
        }
    }
}
