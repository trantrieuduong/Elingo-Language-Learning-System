package com.elingo.common.service.impl;

import com.elingo.common.service.RedisService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.ZSetOperations;
import org.springframework.data.redis.core.script.DefaultRedisScript;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.concurrent.TimeUnit;

@Service
@RequiredArgsConstructor
public class RedisServiceImpl implements RedisService {

    private final StringRedisTemplate stringRedisTemplate;
    private static final DefaultRedisScript<Long> INCR_WITH_TTL = new DefaultRedisScript<>("""
        local c = redis.call('INCR', KEYS[1])
        if c == 1 then redis.call('PEXPIRE', KEYS[1], ARGV[1]) end
        return c
        """, Long.class); // INCR và PEXPIRE chạy trong một bước

    private static final DefaultRedisScript<Long> RELEASE_LOCK = new DefaultRedisScript<>("""
        if redis.call('GET', KEYS[1]) == ARGV[1] then
            return redis.call('DEL', KEYS[1])
        end
        return 0
        """, Long.class);

    @Override
    public void save(String key, String value, long timeoutInMinutes) {
        stringRedisTemplate.opsForValue().set(key, value, timeoutInMinutes, TimeUnit.MINUTES);
    }

    @Override
    public void save(String key, String value, Duration ttl) {
        stringRedisTemplate.opsForValue().set(key, value, ttl);
    }

    @Override
    public String get(String key) {
        return stringRedisTemplate.opsForValue().get(key);
    }

    @Override
    public void delete(String key) {
        stringRedisTemplate.delete(key);
    }

    @Override
    public boolean exists(String key) {
        return Boolean.TRUE.equals(stringRedisTemplate.hasKey(key));
    }

    @Override
    public boolean tryLock(String key, String token, Duration ttl) {
        return Boolean.TRUE.equals(stringRedisTemplate.opsForValue().setIfAbsent(key, token, ttl));
    }

    @Override
    public void releaseLock(String key, String token) {
        stringRedisTemplate.execute(RELEASE_LOCK, List.of(key), token);
    }

    @Override
    public long incrementWithTtl(String key, Duration ttl) {
        return stringRedisTemplate.execute(
                INCR_WITH_TTL, List.of(key), String.valueOf(ttl.toMillis()));
    }

    @Override
    public long getTtlSeconds(String key) {
        Long ttl = stringRedisTemplate.getExpire(key, TimeUnit.SECONDS);
        return ttl == null || ttl < 0 ? 1 : ttl;
    }

    @Override
    public boolean getBit(String key, long offset) {
        return Boolean.TRUE.equals(stringRedisTemplate.opsForValue().getBit(key, offset));
    }

    @Override
    public boolean setBit(String key, long offset, boolean value) {
        return Boolean.TRUE.equals(stringRedisTemplate.opsForValue().setBit(key, offset, value));
    }

    @Override
    public void expireAt(String key, Instant at) {
        stringRedisTemplate.expireAt(key, at);
    }

    @Override
    public void expire(String key, Duration duration) {
        stringRedisTemplate.expire(key, duration);
    }

    @Override
    public Boolean zAdd(String key, String value, double score) {
        return stringRedisTemplate.opsForZSet().add(key, value, score);
    }

    @Override
    public Double zIncrBy(String key, String value, double delta) {
        return stringRedisTemplate.opsForZSet().incrementScore(key, value, delta);
    }

    @Override
    public Double zScore(String key, String value) {
        return stringRedisTemplate.opsForZSet().score(key, value);
    }

    @Override
    public Long zReverseRank(String key, String value) {
        return stringRedisTemplate.opsForZSet().reverseRank(key, value);
    }

    @Override
    public Long zCard(String key) {
        return stringRedisTemplate.opsForZSet().zCard(key);
    }

    @Override
    public Set<ZSetOperations.TypedTuple<String>> zReverseRangeWithScores(String key, long start, long end) {
        return stringRedisTemplate.opsForZSet().reverseRangeWithScores(key, start, end);
    }
}