package com.elingo.auth.service.impl;

import com.elingo.auth.service.JwtService;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jws;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.SignatureAlgorithm;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.util.Date;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

@Service
public class JwtServiceImpl implements JwtService {
    @Value("${jwt.signer-key}")
    private String signerKey;
    @Value("${jwt.access-token-time}")
    private int accessTokenTime;
    @Value("${jwt.refresh-token-time}")
    private int refreshTokenTime;

    @Override
    public String generateAccessToken(String userId, String authorities) {
        long nowMillis = System.currentTimeMillis();
        Map<String, Object> claims = new HashMap<>();

        claims.put("roles", authorities);
        claims.put("token_type", "ACCESS");
        claims.put("iat_ms", nowMillis);

        long liveTime = accessTokenTime * 60 * 1000L;

        return Jwts.builder()
                .setClaims(claims)
                .setSubject(userId)
                .setIssuedAt(new Date(nowMillis))
                .setExpiration(new Date(nowMillis + liveTime))
                .signWith(SignatureAlgorithm.HS256, getSignerKey())
                .compact();
    }

    @Override
    public String generateRefreshToken(String userId) {
        return generateRefreshToken(userId, UUID.randomUUID().toString());
    }

    @Override
    public String generateRefreshToken(String userId, String tokenId) {
        long nowMillis = System.currentTimeMillis();
        Map<String, Object> claims = new HashMap<>();

        claims.put("token_type", "REFRESH");

        long liveTime = refreshTokenTime * 1000L * 60 * 60 * 24;

        return Jwts.builder()
                .setClaims(claims)
                .setSubject(userId)
                .setIssuedAt(new Date(nowMillis))
                .setExpiration(new Date(nowMillis + liveTime))
                .id(tokenId)
                .signWith(SignatureAlgorithm.HS256, getSignerKey())
                .compact();
    }

    @Override
    public Jws<Claims> getClaimsJws(String token) {
        return Jwts.parser()
                .setSigningKey(getSignerKey())
                .build()
                .parseClaimsJws(token);
    }

    private SecretKey getSignerKey() {
        return Keys.hmacShaKeyFor(Decoders.BASE64.decode(signerKey));
    }
}
