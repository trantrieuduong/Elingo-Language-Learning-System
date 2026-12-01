package com.elingo.auth.service;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jws;

public interface JwtService {
    String generateAccessToken(String userId, String authorities);
    String generateRefreshToken(String userId);
    String generateRefreshToken(String userId, String tokenId);
    Jws<Claims> getClaimsJws(String token);

    static long extractIssuedAtMillis(Claims claims) {
        Number iatMs = claims.get("iat_ms", Number.class);
        if (iatMs != null) {
            return iatMs.longValue();
        }
        return claims.getIssuedAt() != null ? claims.getIssuedAt().getTime() : 0L;
    }
}
