package com.elingo.auth.scheduler;

import com.elingo.auth.repository.RefreshTokenRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Component
@RequiredArgsConstructor
@Slf4j(topic = "REFRESH-TOKEN-CLEANUP-SCHEDULER")
public class RefreshTokenCleanupScheduler {

    private final RefreshTokenRepository refreshTokenRepository;

    /**
     * Tác vụ định kỳ hằng ngày lúc 03:00 sáng quét và xóa các refresh token đã hết hạn.
     */
    @Scheduled(cron = "0 0 3 * * *")
    @Transactional
    public void cleanupExpiredRefreshTokens() {
        try {
            int deletedCount = refreshTokenRepository.deleteExpiredTokens(LocalDateTime.now());
            log.info("Expired refresh tokens cleanup completed deletedCount={}", deletedCount);
        } catch (Exception ex) {
            log.error("Expired refresh tokens cleanup failed", ex);
        }
    }
}
