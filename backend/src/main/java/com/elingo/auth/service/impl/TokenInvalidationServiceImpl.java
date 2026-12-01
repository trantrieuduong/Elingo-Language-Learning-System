package com.elingo.auth.service.impl;

import com.elingo.auth.repository.RefreshTokenRepository;
import com.elingo.auth.service.TokenInvalidationService;
import com.elingo.common.service.RedisService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.time.Duration;
import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
@Slf4j(topic = "TOKEN-INVALIDATION-SERVICE")
public class TokenInvalidationServiceImpl implements TokenInvalidationService {

    private static final String PWD_CHANGED_KEY_PREFIX = "auth:pwd_changed_at:";

    private final RefreshTokenRepository refreshTokenRepository;
    private final RedisService redisService;

    @Value("${jwt.access-token-time:15}")
    private int accessTokenMinutes;

    @Override
    public void invalidateAllUserTokens(Long userId, String reason) {
        LocalDateTime now = LocalDateTime.now();
        int revokedCount = refreshTokenRepository.revokeAllActiveByUserId(userId, now, reason);
        long invalidatedAtMillis = System.currentTimeMillis();

        Runnable cacheWriter = () -> saveInvalidationTimestamp(userId, invalidatedAtMillis);
        if (TransactionSynchronizationManager.isActualTransactionActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    cacheWriter.run();
                }
            });
        } else {
            cacheWriter.run();
        }

        log.info("Invalidated user tokens userId={} revokedRefreshTokens={} reason={}",
                userId, revokedCount, reason);
    }

    @Override
    public boolean isAccessTokenInvalidated(Long userId, long issuedAtMillis) {
        String rawTimestamp = redisService.get(buildKey(userId));
        if (rawTimestamp == null || rawTimestamp.isBlank()) {
            return false;
        }
        try {
            long pwdChangedAtMillis = Long.parseLong(rawTimestamp);
            return issuedAtMillis < pwdChangedAtMillis;
        } catch (NumberFormatException ex) {
            log.warn("Invalid password changed timestamp in cache userId={} value={}", userId, rawTimestamp);
            return false;
        }
    }

    private void saveInvalidationTimestamp(Long userId, long timestampMillis) {
        Duration ttl = Duration.ofMinutes(Math.max(1, accessTokenMinutes) + 1L);
        redisService.save(buildKey(userId), String.valueOf(timestampMillis), ttl);
    }

    private String buildKey(Long userId) {
        return PWD_CHANGED_KEY_PREFIX + userId;
    }
}
