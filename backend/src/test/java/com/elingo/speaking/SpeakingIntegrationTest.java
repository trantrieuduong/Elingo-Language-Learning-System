package com.elingo.speaking;

import com.elingo.BaseIntegrationTest;
import com.elingo.auth.service.JwtService;
import com.elingo.speaking.entity.ParticipantRole;
import com.elingo.speaking.entity.SpeakingParticipant;
import com.elingo.speaking.entity.SpeakingRoom;
import com.elingo.speaking.entity.SpeakingRoomStatus;
import com.elingo.speaking.repository.SpeakingParticipantRepository;
import com.elingo.speaking.repository.SpeakingRoomRepository;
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

public class SpeakingIntegrationTest extends BaseIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private SpeakingRoomRepository speakingRoomRepository;

    @Autowired
    private SpeakingParticipantRepository speakingParticipantRepository;

    @Autowired
    private JwtService jwtService;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private User hostUser;
    private User guestUser;
    private String hostToken;
    private String guestToken;

    @BeforeEach
    void setUp() {
        hostUser = userRepository.save(User.builder()
                .username("speaking_host")
                .email("speaking_host@elingo.test")
                .passwordHash(passwordEncoder.encode("Password123@"))
                .fullName("Speaking Host")
                .role(Role.USER)
                .isActive(true)
                .isVerified(true)
                .build());
        hostToken = jwtService.generateAccessToken(hostUser.getId().toString(), hostUser.getRole().name());

        guestUser = userRepository.save(User.builder()
                .username("speaking_guest")
                .email("speaking_guest@elingo.test")
                .passwordHash(passwordEncoder.encode("Password123@"))
                .fullName("Speaking Guest")
                .role(Role.USER)
                .isActive(true)
                .isVerified(true)
                .build());
        guestToken = jwtService.generateAccessToken(guestUser.getId().toString(), guestUser.getRole().name());
    }

    private SpeakingRoom persistRoom(String code, String topic, short maxParticipants, SpeakingRoomStatus status, boolean isPrivate) {
        return speakingRoomRepository.save(SpeakingRoom.builder()
                .roomCode(code)
                .host(hostUser)
                .topic(topic)
                .maxParticipants(maxParticipants)
                .status(status)
                .isPrivate(isPrivate)
                .startedAt(status == SpeakingRoomStatus.ACTIVE || status == SpeakingRoomStatus.CLOSED ? LocalDateTime.now().minusMinutes(10) : null)
                .endedAt(status == SpeakingRoomStatus.CLOSED ? LocalDateTime.now() : null)
                .build());
    }

    private SpeakingParticipant persistParticipant(SpeakingRoom room, User user, ParticipantRole role,
                                                   LocalDateTime joinedAt, LocalDateTime leftAt, LocalDateTime kickedAt) {
        return speakingParticipantRepository.save(SpeakingParticipant.builder()
                .room(room)
                .user(user)
                .role(role)
                .joinedAt(joinedAt)
                .leftAt(leftAt)
                .kickedAt(kickedAt)
                .build());
    }

    @Nested
    @DisplayName("GET /speaking-rooms - Lobby and Room Detail")
    class LobbyAndDetailTests {

        @Test
        @DisplayName("List open rooms: Filters by keyword and maxParticipants, excludes CLOSED and private rooms")
        void testListOpenRooms_Success() throws Exception {
            SpeakingRoom openRoom = persistRoom("OPEN01", "Travel Stories", (short) 4, SpeakingRoomStatus.WAITING, false);
            persistParticipant(openRoom, hostUser, ParticipantRole.HOST, LocalDateTime.now().minusMinutes(5), null, null);

            SpeakingRoom privateRoom = persistRoom("PRIV01", "Travel Secret", (short) 4, SpeakingRoomStatus.WAITING, true);
            persistParticipant(privateRoom, hostUser, ParticipantRole.HOST, LocalDateTime.now().minusMinutes(5), null, null);

            persistRoom("CLOS01", "Travel Closed", (short) 4, SpeakingRoomStatus.CLOSED, false);

            mockMvc.perform(get("/speaking-rooms")
                            .header("Authorization", "Bearer " + guestToken)
                            .param("keyword", "Travel")
                            .param("maxParticipants", "4")
                            .param("page", "1"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.page").value(1))
                    .andExpect(jsonPath("$.data.content", hasSize(1)))
                    .andExpect(jsonPath("$.data.content[0].roomCode").value("OPEN01"))
                    .andExpect(jsonPath("$.data.content[0].participantCount").value(1));
        }

        @Test
        @DisplayName("Get room detail: Success returns active participants, 404 for unknown code")
        void testGetRoomDetail() throws Exception {
            SpeakingRoom room = persistRoom("ROOM01", "Daily English", (short) 4, SpeakingRoomStatus.ACTIVE, false);
            persistParticipant(room, hostUser, ParticipantRole.HOST, LocalDateTime.now().minusMinutes(5), null, null);
            persistParticipant(room, guestUser, ParticipantRole.GUEST, LocalDateTime.now().minusMinutes(3), null, null);

            mockMvc.perform(get("/speaking-rooms/{roomCode}", "ROOM01")
                            .header("Authorization", "Bearer " + guestToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.roomCode").value("ROOM01"))
                    .andExpect(jsonPath("$.data.participants", hasSize(2)));

            mockMvc.perform(get("/speaking-rooms/{roomCode}", "UNKNOWN")
                            .header("Authorization", "Bearer " + guestToken))
                    .andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.errors[0].code").value("SPEAKING_ROOM_NOT_FOUND"));
        }

        @Test
        @DisplayName("List open rooms: Fail when unauthenticated")
        void testListOpenRooms_FailUnauthenticated() throws Exception {
            mockMvc.perform(get("/speaking-rooms"))
                    .andExpect(status().isForbidden());
        }
    }

    @Nested
    @DisplayName("GET /speaking-rooms/{roomCode}/bans and /ice-config")
    class BansAndIceConfigTests {

        @Test
        @DisplayName("List bans: Host sees kicked users, non-host receives 403 SPEAKING_NOT_HOST")
        void testListBans_HostOnly() throws Exception {
            SpeakingRoom room = persistRoom("BAN001", "Moderation Room", (short) 4, SpeakingRoomStatus.ACTIVE, false);
            persistParticipant(room, hostUser, ParticipantRole.HOST, LocalDateTime.now().minusMinutes(10), null, null);
            persistParticipant(room, guestUser, ParticipantRole.GUEST,
                    LocalDateTime.now().minusMinutes(8), LocalDateTime.now().minusMinutes(2), LocalDateTime.now().minusMinutes(2));

            mockMvc.perform(get("/speaking-rooms/{roomCode}/bans", "BAN001")
                            .header("Authorization", "Bearer " + hostToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data", hasSize(1)))
                    .andExpect(jsonPath("$.data[0].displayName").value("Speaking Guest"));

            mockMvc.perform(get("/speaking-rooms/{roomCode}/bans", "BAN001")
                            .header("Authorization", "Bearer " + guestToken))
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.success").value(false))
                    .andExpect(jsonPath("$.errors[0].code").value("SPEAKING_NOT_HOST"));
        }

        @Test
        @DisplayName("Get ICE config: Returns STUN/TURN servers for authenticated user")
        void testGetIceConfig_Success() throws Exception {
            mockMvc.perform(get("/speaking-rooms/ice-config")
                            .header("Authorization", "Bearer " + guestToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.iceServers").isArray());
        }
    }

    @Nested
    @DisplayName("GET /speaking-rooms/history and /history/summary")
    class HistoryTests {

        @Test
        @DisplayName("Get speaking history and summary: Aggregates finished visits per room")
        void testGetHistoryAndSummary_Success() throws Exception {
            SpeakingRoom room = persistRoom("HIST01", "IELTS Speaking", (short) 4, SpeakingRoomStatus.WAITING, false);
            LocalDateTime t1Start = LocalDateTime.now().minusMinutes(20);
            LocalDateTime t1End = LocalDateTime.now().minusMinutes(15);
            LocalDateTime t2Start = LocalDateTime.now().minusMinutes(10);
            LocalDateTime t2End = LocalDateTime.now().minusMinutes(5);

            persistParticipant(room, guestUser, ParticipantRole.GUEST, t1Start, t1End, null);
            persistParticipant(room, guestUser, ParticipantRole.GUEST, t2Start, t2End, null);

            mockMvc.perform(get("/speaking-rooms/history")
                            .header("Authorization", "Bearer " + guestToken)
                            .param("keyword", "IELTS")
                            .param("page", "1"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.content", hasSize(1)))
                    .andExpect(jsonPath("$.data.content[0].roomCode").value("HIST01"))
                    .andExpect(jsonPath("$.data.content[0].visitCount").value(2))
                    .andExpect(jsonPath("$.data.content[0].canRejoin").value(true));

            mockMvc.perform(get("/speaking-rooms/history/summary")
                            .header("Authorization", "Bearer " + guestToken))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.roomCount").value(1))
                    .andExpect(jsonPath("$.data.sessionCount").value(2));
        }
    }
}
