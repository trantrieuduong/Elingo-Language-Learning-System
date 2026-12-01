package com.elingo.auth.service;

import com.elingo.auth.repository.RefreshTokenRepository;
import com.elingo.auth.service.impl.TokenInvalidationServiceImpl;
import com.elingo.common.service.RedisService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.time.Duration;
import java.time.LocalDateTime;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
@Tag("unit")
@DisplayName("TokenInvalidationService")
class TokenInvalidationServiceTest {

    @Mock
    private RefreshTokenRepository refreshTokenRepository;

    @Mock
    private RedisService redisService;

    @InjectMocks
    private TokenInvalidationServiceImpl tokenInvalidationService;

    private static final Long USER_ID = 1L;
    private static final String CACHE_KEY = "auth:pwd_changed_at:1";

    @BeforeEach
    void setUp() {
        ReflectionTestUtils.setField(tokenInvalidationService, "accessTokenMinutes", 15);
    }

    @AfterEach
    void tearDown() {
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.clearSynchronization();
        }
        TransactionSynchronizationManager.setActualTransactionActive(false);
    }

    @Nested
    @DisplayName("invalidateAllUserTokens")
    class InvalidateAllUserTokens {

        @Test
        @DisplayName("should revoke refresh tokens and write cache immediately when no active transaction")
        void shouldRevokeTokensAndWriteCacheImmediately_whenNoActiveTransaction() {
            // given
            when(refreshTokenRepository.revokeAllActiveByUserId(eq(USER_ID), any(LocalDateTime.class), eq("PASSWORD_RESET")))
                    .thenReturn(2);

            // when
            tokenInvalidationService.invalidateAllUserTokens(USER_ID, "PASSWORD_RESET");

            // then
            verify(refreshTokenRepository).revokeAllActiveByUserId(eq(USER_ID), any(LocalDateTime.class), eq("PASSWORD_RESET"));
            verify(redisService).save(eq(CACHE_KEY), anyString(), eq(Duration.ofMinutes(16)));
        }

        @Test
        @DisplayName("should defer cache write until afterCommit when transaction is active")
        void shouldDeferCacheWriteUntilAfterCommit_whenTransactionActive() {
            // given
            TransactionSynchronizationManager.initSynchronization();
            TransactionSynchronizationManager.setActualTransactionActive(true);
            when(refreshTokenRepository.revokeAllActiveByUserId(eq(USER_ID), any(LocalDateTime.class), eq("ADMIN_PASSWORD_RESET")))
                    .thenReturn(1);

            // when
            tokenInvalidationService.invalidateAllUserTokens(USER_ID, "ADMIN_PASSWORD_RESET");

            // then
            verify(refreshTokenRepository).revokeAllActiveByUserId(eq(USER_ID), any(LocalDateTime.class), eq("ADMIN_PASSWORD_RESET"));
            verify(redisService, never()).save(anyString(), anyString(), any(Duration.class));

            for (TransactionSynchronization synchronization : TransactionSynchronizationManager.getSynchronizations()) {
                synchronization.afterCommit();
            }
            verify(redisService).save(eq(CACHE_KEY), anyString(), eq(Duration.ofMinutes(16)));
        }
    }

    @Nested
    @DisplayName("isAccessTokenInvalidated")
    class IsAccessTokenInvalidated {

        @Test
        @DisplayName("should return false when cache has no timestamp")
        void shouldReturnFalse_whenCacheIsNull() {
            // given
            when(redisService.get(CACHE_KEY)).thenReturn(null);

            // when
            boolean result = tokenInvalidationService.isAccessTokenInvalidated(USER_ID, 1000L);

            // then
            assertThat(result).isFalse();
        }

        @Test
        @DisplayName("should return false when cache value is blank")
        void shouldReturnFalse_whenCacheIsBlank() {
            // given
            when(redisService.get(CACHE_KEY)).thenReturn("   ");

            // when
            boolean result = tokenInvalidationService.isAccessTokenInvalidated(USER_ID, 1000L);

            // then
            assertThat(result).isFalse();
        }

        @Test
        @DisplayName("should return false when cache value is not a valid number")
        void shouldReturnFalse_whenCacheValueInvalidNumber() {
            // given
            when(redisService.get(CACHE_KEY)).thenReturn("not-a-number");

            // when
            boolean result = tokenInvalidationService.isAccessTokenInvalidated(USER_ID, 1000L);

            // then
            assertThat(result).isFalse();
        }

        @Test
        @DisplayName("should return true when token issuedAt is before passwordChangedAt")
        void shouldReturnTrue_whenTokenIssuedBeforePasswordChange() {
            // given
            when(redisService.get(CACHE_KEY)).thenReturn("2000");

            // when
            boolean result = tokenInvalidationService.isAccessTokenInvalidated(USER_ID, 1500L);

            // then
            assertThat(result).isTrue();
        }

        @Test
        @DisplayName("should return false when token issuedAt equals passwordChangedAt")
        void shouldReturnFalse_whenTokenIssuedAtEqualsPasswordChange() {
            // given
            when(redisService.get(CACHE_KEY)).thenReturn("2000");

            // when
            boolean result = tokenInvalidationService.isAccessTokenInvalidated(USER_ID, 2000L);

            // then
            assertThat(result).isFalse();
        }

        @Test
        @DisplayName("should return false when token issuedAt is after passwordChangedAt")
        void shouldReturnFalse_whenTokenIssuedAfterPasswordChange() {
            // given
            when(redisService.get(CACHE_KEY)).thenReturn("2000");

            // when
            boolean result = tokenInvalidationService.isAccessTokenInvalidated(USER_ID, 2500L);

            // then
            assertThat(result).isFalse();
        }
    }
}
