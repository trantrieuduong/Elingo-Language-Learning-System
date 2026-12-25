package com.elingo.user.dto.response;

import java.time.LocalDateTime;

public record ProductTourStatusResponse(
        String version,
        boolean seen,
        LocalDateTime userCreatedAt
) {
}
