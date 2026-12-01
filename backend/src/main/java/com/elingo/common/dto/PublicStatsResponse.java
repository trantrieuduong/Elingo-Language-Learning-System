package com.elingo.common.dto;

public record PublicStatsResponse(
        long learnersCount,
        long lessonsCount,
        long decksCount
) {
}
