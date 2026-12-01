package com.elingo.auth.service;

import com.elingo.auth.service.impl.JwtServiceImpl;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.Date;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
@Tag("unit")
@DisplayName("JwtService")
class JwtServiceTest {

    private JwtServiceImpl jwtService;

    private static final String SIGNER_KEY = Base64.getEncoder().encodeToString(
            "0123456789abcdef0123456789abcdef0123456789abcdef".getBytes(StandardCharsets.UTF_8)
    );

    @BeforeEach
    void setUp() {
        jwtService = new JwtServiceImpl();
        ReflectionTestUtils.setField(jwtService, "signerKey", SIGNER_KEY);
        ReflectionTestUtils.setField(jwtService, "accessTokenTime", 15);
        ReflectionTestUtils.setField(jwtService, "refreshTokenTime", 14);
    }

    @Nested
    @DisplayName("generateAccessToken")
    class GenerateAccessToken {

        @Test
        @DisplayName("should generate access token with roles, token_type and iat_ms claims")
        void shouldGenerateAccessToken_withExpectedClaims() {
            // when
            String token = jwtService.generateAccessToken("10", "USER");
            Claims claims = jwtService.getClaimsJws(token).getBody();

            // then
            assertThat(claims.getSubject()).isEqualTo("10");
            assertThat(claims.get("roles", String.class)).isEqualTo("USER");
            assertThat(claims.get("token_type", String.class)).isEqualTo("ACCESS");
            assertThat(claims.get("iat_ms", Number.class)).isNotNull();
            assertThat(claims.getExpiration()).isAfter(claims.getIssuedAt());
        }
    }

    @Nested
    @DisplayName("generateRefreshToken")
    class GenerateRefreshToken {

        @Test
        @DisplayName("should generate refresh token with random jti when tokenId not provided")
        void shouldGenerateRefreshToken_withGeneratedJti() {
            // when
            String token = jwtService.generateRefreshToken("10");
            Claims claims = jwtService.getClaimsJws(token).getBody();

            // then
            assertThat(claims.getSubject()).isEqualTo("10");
            assertThat(claims.get("token_type", String.class)).isEqualTo("REFRESH");
            assertThat(claims.getId()).isNotBlank();
            assertThat(claims.getExpiration()).isAfter(claims.getIssuedAt());
        }

        @Test
        @DisplayName("should generate refresh token with specified tokenId as jti")
        void shouldGenerateRefreshToken_withSpecifiedTokenId() {
            // when
            String token = jwtService.generateRefreshToken("10", "custom-token-id-123");
            Claims claims = jwtService.getClaimsJws(token).getBody();

            // then
            assertThat(claims.getSubject()).isEqualTo("10");
            assertThat(claims.get("token_type", String.class)).isEqualTo("REFRESH");
            assertThat(claims.getId()).isEqualTo("custom-token-id-123");
        }
    }

    @Nested
    @DisplayName("getClaimsJws")
    class GetClaimsJws {

        @Test
        @DisplayName("should throw JwtException when token is malformed")
        void shouldThrowJwtException_whenTokenMalformed() {
            assertThatThrownBy(() -> jwtService.getClaimsJws("invalid.jwt.token"))
                    .isInstanceOf(JwtException.class);
        }
    }

    @Nested
    @DisplayName("extractIssuedAtMillis")
    class ExtractIssuedAtMillis {

        @Test
        @DisplayName("should return iat_ms when claim is present")
        void shouldReturnIatMs_whenClaimPresent() {
            // given
            Claims claims = mock(Claims.class);
            when(claims.get("iat_ms", Number.class)).thenReturn(1700000000123L);

            // when
            long result = JwtService.extractIssuedAtMillis(claims);

            // then
            assertThat(result).isEqualTo(1700000000123L);
        }

        @Test
        @DisplayName("should fallback to issuedAt when iat_ms is absent")
        void shouldFallbackToIssuedAt_whenIatMsAbsent() {
            // given
            Claims claims = mock(Claims.class);
            Date issuedAt = new Date(1700000000000L);
            when(claims.get("iat_ms", Number.class)).thenReturn(null);
            when(claims.getIssuedAt()).thenReturn(issuedAt);

            // when
            long result = JwtService.extractIssuedAtMillis(claims);

            // then
            assertThat(result).isEqualTo(1700000000000L);
        }

        @Test
        @DisplayName("should return 0 when both iat_ms and issuedAt are null")
        void shouldReturnZero_whenBothNull() {
            // given
            Claims claims = mock(Claims.class);
            when(claims.get("iat_ms", Number.class)).thenReturn(null);
            when(claims.getIssuedAt()).thenReturn(null);

            // when
            long result = JwtService.extractIssuedAtMillis(claims);

            // then
            assertThat(result).isZero();
        }
    }
}
