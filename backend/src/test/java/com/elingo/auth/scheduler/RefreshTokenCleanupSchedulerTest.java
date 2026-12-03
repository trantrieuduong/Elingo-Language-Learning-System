package com.elingo.auth.scheduler;

import com.elingo.auth.repository.RefreshTokenRepository;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
@Tag("unit")
@DisplayName("RefreshTokenCleanupScheduler")
class RefreshTokenCleanupSchedulerTest {

    @Mock
    private RefreshTokenRepository refreshTokenRepository;

    @InjectMocks
    private RefreshTokenCleanupScheduler refreshTokenCleanupScheduler;

    @Nested
    @DisplayName("cleanupExpiredRefreshTokens")
    class CleanupExpiredRefreshTokens {

        @Test
        @DisplayName("should delete expired tokens when expired records exist")
        void shouldDeleteExpiredTokens_whenExpiredRecordsExist() {
            // given
            LocalDateTime before = LocalDateTime.now();
            when(refreshTokenRepository.deleteExpiredTokens(any(LocalDateTime.class))).thenReturn(5);

            // when
            refreshTokenCleanupScheduler.cleanupExpiredRefreshTokens();
            LocalDateTime after = LocalDateTime.now();

            // then
            ArgumentCaptor<LocalDateTime> nowCaptor = ArgumentCaptor.forClass(LocalDateTime.class);
            verify(refreshTokenRepository).deleteExpiredTokens(nowCaptor.capture());
            assertThat(nowCaptor.getValue())
                    .isNotNull()
                    .isAfterOrEqualTo(before)
                    .isBeforeOrEqualTo(after);
        }

        @Test
        @DisplayName("should complete normally when no expired tokens exist")
        void shouldCompleteNormally_whenNoExpiredTokensExist() {
            // given
            LocalDateTime before = LocalDateTime.now();
            when(refreshTokenRepository.deleteExpiredTokens(any(LocalDateTime.class))).thenReturn(0);

            // when
            refreshTokenCleanupScheduler.cleanupExpiredRefreshTokens();
            LocalDateTime after = LocalDateTime.now();

            // then
            ArgumentCaptor<LocalDateTime> nowCaptor = ArgumentCaptor.forClass(LocalDateTime.class);
            verify(refreshTokenRepository).deleteExpiredTokens(nowCaptor.capture());
            assertThat(nowCaptor.getValue())
                    .isNotNull()
                    .isAfterOrEqualTo(before)
                    .isBeforeOrEqualTo(after);
        }

        @Test
        @DisplayName("should handle exception gracefully when repository throws exception")
        void shouldHandleExceptionGracefully_whenRepositoryThrowsException() {
            // given
            when(refreshTokenRepository.deleteExpiredTokens(any(LocalDateTime.class)))
                    .thenThrow(new RuntimeException("Database connection failure"));

            // when & then
            assertThatCode(() -> refreshTokenCleanupScheduler.cleanupExpiredRefreshTokens())
                    .doesNotThrowAnyException();
            verify(refreshTokenRepository).deleteExpiredTokens(any(LocalDateTime.class));
        }
    }
}
