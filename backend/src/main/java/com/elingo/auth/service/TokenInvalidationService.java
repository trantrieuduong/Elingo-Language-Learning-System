package com.elingo.auth.service;

public interface TokenInvalidationService {

    /**
     * Thu hồi toàn bộ refresh token trong DB và lưu mốc thời gian vô hiệu hóa access token vào cache.
     */
    void invalidateAllUserTokens(Long userId, String reason);

    /**
     * Kiểm tra access token có bị vô hiệu hóa dựa trên thời điểm phát hành (epoch millis) hay không.
     */
    boolean isAccessTokenInvalidated(Long userId, long issuedAtMillis);
}
