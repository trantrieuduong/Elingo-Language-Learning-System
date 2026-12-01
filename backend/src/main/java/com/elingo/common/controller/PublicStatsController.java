package com.elingo.common.controller;

import com.elingo.common.dto.ApiResponse;
import com.elingo.common.dto.PublicStatsResponse;
import com.elingo.common.service.PublicStatsService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/public/stats")
@RequiredArgsConstructor
@Tag(name = "Public Stats", description = "Thống kê công khai cho trang chủ")
public class PublicStatsController {

    private final PublicStatsService publicStatsService;

    @GetMapping
    @Operation(summary = "Fetch public statistics", description = "Returns the total number of learners, lessons, and vocabulary sets")
    public ApiResponse<PublicStatsResponse> getPublicStats() {
        return ApiResponse.<PublicStatsResponse>builder()
                .success(true)
                .data(publicStatsService.getPublicStats())
                .build();
    }
}
