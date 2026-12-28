package com.elingo.battle;

import com.elingo.BaseIntegrationTest;
import com.elingo.auth.service.JwtService;
import com.elingo.battle.entity.BattleAnswer;
import com.elingo.battle.entity.BattleMatch;
import com.elingo.battle.entity.BattleMatchStatus;
import com.elingo.battle.entity.BattleMatchType;
import com.elingo.battle.entity.BattleMode;
import com.elingo.battle.entity.BattleParticipant;
import com.elingo.battle.entity.BattleQuestion;
import com.elingo.battle.repository.BattleAnswerRepository;
import com.elingo.battle.repository.BattleMatchRepository;
import com.elingo.battle.repository.BattleParticipantRepository;
import com.elingo.battle.repository.BattleQuestionRepository;
import com.elingo.user.entity.Role;
import com.elingo.user.entity.User;
import com.elingo.user.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDateTime;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

public class BattleIntegrationTest extends BaseIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private BattleMatchRepository battleMatchRepository;

    @Autowired
    private BattleParticipantRepository battleParticipantRepository;

    @Autowired
    private BattleQuestionRepository battleQuestionRepository;

    @Autowired
    private BattleAnswerRepository battleAnswerRepository;

    @Autowired
    private JwtService jwtService;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private User playerOne;
    private User playerTwo;
    private User outsider;
    private String playerOneToken;
    private String outsiderToken;

    @BeforeEach
    void setUp() {
        playerOne = userRepository.save(User.builder()
                .username("battle_p1")
                .email("battle_p1@elingo.test")
                .passwordHash(passwordEncoder.encode("Password123@"))
                .fullName("Player One")
                .role(Role.USER)
                .isActive(true)
                .isVerified(true)
                .build());
        playerOneToken = jwtService.generateAccessToken(playerOne.getId().toString(), playerOne.getRole().name());

        playerTwo = userRepository.save(User.builder()
                .username("battle_p2")
                .email("battle_p2@elingo.test")
                .passwordHash(passwordEncoder.encode("Password123@"))
                .fullName("Player Two")
                .role(Role.USER)
                .isActive(true)
                .isVerified(true)
                .build());

        outsider = userRepository.save(User.builder()
                .username("battle_outsider")
                .email("battle_outsider@elingo.test")
                .passwordHash(passwordEncoder.encode("Password123@"))
                .fullName("Outsider")
                .role(Role.USER)
                .isActive(true)
                .isVerified(true)
                .build());
        outsiderToken = jwtService.generateAccessToken(outsider.getId().toString(), outsider.getRole().name());
    }

    private BattleMatch persistFinishedMatch(BattleMode mode, BattleMatchType matchType, User winner,
                                             int p1Score, int p2Score, LocalDateTime finishedAt) {
        BattleMatch match = battleMatchRepository.save(BattleMatch.builder()
                .mode(mode)
                .matchType(matchType)
                .status(BattleMatchStatus.FINISHED)
                .winner(winner)
                .totalRounds((short) 1)
                .startedAt(finishedAt.minusMinutes(2))
                .finishedAt(finishedAt)
                .build());

        battleParticipantRepository.save(BattleParticipant.builder()
                .match(match)
                .user(playerOne)
                .score(p1Score)
                .correctCount(p1Score > 0 ? 1 : 0)
                .isWinner(winner != null && winner.getId().equals(playerOne.getId()))
                .build());

        battleParticipantRepository.save(BattleParticipant.builder()
                .match(match)
                .user(playerTwo)
                .score(p2Score)
                .correctCount(p2Score > 0 ? 1 : 0)
                .isWinner(winner != null && winner.getId().equals(playerTwo.getId()))
                .build());

        return match;
    }

    @Nested
    @DisplayName("GET /battles/history")
    class HistoryTests {

        @Test
        @DisplayName("Get battle history: Filters by result, mode, matchType and excludes unfinished matches")
        void testGetHistory_FilteredAndPaginated() throws Exception {
            LocalDateTime now = LocalDateTime.now();
            persistFinishedMatch(BattleMode.TYPING, BattleMatchType.RANDOM, playerOne, 150, 80, now.minusMinutes(10));
            persistFinishedMatch(BattleMode.MULTIPLE_CHOICE, BattleMatchType.ROOM, playerTwo, 70, 120, now.minusMinutes(5));
            persistFinishedMatch(BattleMode.TYPING, BattleMatchType.RANDOM, null, 100, 100, now.minusMinutes(1));

            // Unfinished match should not appear
            BattleMatch inProgress = battleMatchRepository.save(BattleMatch.builder()
                    .mode(BattleMode.TYPING)
                    .matchType(BattleMatchType.RANDOM)
                    .status(BattleMatchStatus.IN_PROGRESS)
                    .totalRounds((short) 5)
                    .startedAt(now)
                    .build());
            battleParticipantRepository.save(BattleParticipant.builder().match(inProgress).user(playerOne).build());

            mockMvc.perform(get("/battles/history")
                            .header("Authorization", "Bearer " + playerOneToken)
                            .param("page", "1"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.page").value(1))
                    .andExpect(jsonPath("$.data.content", hasSize(3)));

            mockMvc.perform(get("/battles/history")
                            .header("Authorization", "Bearer " + playerOneToken)
                            .param("result", "WIN")
                            .param("mode", "TYPING")
                            .param("matchType", "RANDOM")
                            .param("page", "1"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.content", hasSize(1)))
                    .andExpect(jsonPath("$.data.content[0].result").value("WIN"))
                    .andExpect(jsonPath("$.data.content[0].myScore").value(150))
                    .andExpect(jsonPath("$.data.content[0].opponentScore").value(80))
                    .andExpect(jsonPath("$.data.content[0].opponent.displayName").value("Player Two"));
        }

        @Test
        @DisplayName("Get battle history: Fail when unauthenticated")
        void testGetHistory_FailUnauthenticated() throws Exception {
            mockMvc.perform(get("/battles/history"))
                    .andExpect(status().isForbidden());
        }
    }

    @Nested
    @DisplayName("GET /battles/stats")
    class StatsTests {

        @Test
        @DisplayName("Get battle stats: Computes wins, losses, draws and winRate accurately")
        void testGetStats_Success() throws Exception {
            LocalDateTime now = LocalDateTime.now();
            persistFinishedMatch(BattleMode.TYPING, BattleMatchType.RANDOM, playerOne, 120, 60, now.minusMinutes(20));
            persistFinishedMatch(BattleMode.TYPING, BattleMatchType.RANDOM, playerOne, 130, 90, now.minusMinutes(15));
            persistFinishedMatch(BattleMode.MULTIPLE_CHOICE, BattleMatchType.ROOM, playerTwo, 40, 100, now.minusMinutes(10));
            persistFinishedMatch(BattleMode.TYPING, BattleMatchType.RANDOM, null, 80, 80, now.minusMinutes(5));

            mockMvc.perform(get("/battles/stats")
                            .header("Authorization", "Bearer " + playerOneToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.totalMatches").value(4))
                    .andExpect(jsonPath("$.data.wins").value(2))
                    .andExpect(jsonPath("$.data.losses").value(1))
                    .andExpect(jsonPath("$.data.draws").value(1))
                    .andExpect(jsonPath("$.data.winRate").value(50.0));
        }
    }

    @Nested
    @DisplayName("GET /battles/{matchId}")
    class MatchDetailTests {

        @Test
        @DisplayName("Get match detail: Success returns round-by-round answers for participant")
        void testGetMatchDetail_Success() throws Exception {
            LocalDateTime now = LocalDateTime.now();
            BattleMatch match = persistFinishedMatch(BattleMode.TYPING, BattleMatchType.RANDOM, playerOne, 100, 0, now);
            BattleParticipant p1Part = battleParticipantRepository.findByMatchIdAndUserId(match.getId(), playerOne.getId()).orElseThrow();

            BattleQuestion question = battleQuestionRepository.save(BattleQuestion.builder()
                    .match(match)
                    .roundNo((short) 1)
                    .term("ephemeral")
                    .correctAnswer("short-lived")
                    .timeLimitMs(15000)
                    .build());

            battleAnswerRepository.save(BattleAnswer.builder()
                    .question(question)
                    .participant(p1Part)
                    .typedAnswer("short-lived")
                    .isCorrect(true)
                    .responseTimeMs(2300)
                    .build());

            mockMvc.perform(get("/battles/{matchId}", match.getId())
                            .header("Authorization", "Bearer " + playerOneToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.matchId").value(match.getId()))
                    .andExpect(jsonPath("$.data.rounds", hasSize(1)))
                    .andExpect(jsonPath("$.data.rounds[0].term").value("ephemeral"))
                    .andExpect(jsonPath("$.data.rounds[0].answers", hasSize(2)));
        }

        @Test
        @DisplayName("Get match detail: Fail with BATTLE_PARTICIPANT_NOT_FOUND for non-participant")
        void testGetMatchDetail_FailNonParticipant() throws Exception {
            BattleMatch match = persistFinishedMatch(BattleMode.TYPING, BattleMatchType.RANDOM, playerOne, 100, 50, LocalDateTime.now());

            mockMvc.perform(get("/battles/{matchId}", match.getId())
                            .header("Authorization", "Bearer " + outsiderToken))
                    .andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("BATTLE_PARTICIPANT_NOT_FOUND"));
        }

        @Test
        @DisplayName("Get match detail: Fail with BATTLE_MATCH_NOT_FOUND for missing or unfinished match")
        void testGetMatchDetail_FailNotFoundOrUnfinished() throws Exception {
            mockMvc.perform(get("/battles/{matchId}", 999999L)
                            .header("Authorization", "Bearer " + playerOneToken))
                    .andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.errors[0].code").value("BATTLE_MATCH_NOT_FOUND"));

            BattleMatch waiting = battleMatchRepository.save(BattleMatch.builder()
                    .mode(BattleMode.TYPING)
                    .matchType(BattleMatchType.RANDOM)
                    .status(BattleMatchStatus.WAITING)
                    .totalRounds((short) 5)
                    .build());
            battleParticipantRepository.save(BattleParticipant.builder().match(waiting).user(playerOne).build());

            mockMvc.perform(get("/battles/{matchId}", waiting.getId())
                            .header("Authorization", "Bearer " + playerOneToken))
                    .andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.errors[0].code").value("BATTLE_MATCH_NOT_FOUND"));
        }
    }
}
