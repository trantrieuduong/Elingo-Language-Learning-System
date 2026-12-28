package com.elingo.learning.lesson.controller;

import com.elingo.common.annotation.CurrentUserId;
import com.elingo.common.dto.ApiResponse;
import com.elingo.common.dto.PageResponse;
import com.elingo.learning.lesson.dto.request.GetPublishedLessonsRequest;
import com.elingo.learning.lesson.dto.response.LessonDetailResponse;
import com.elingo.learning.lesson.dto.response.LessonResponse;
import com.elingo.learning.lesson.dto.response.LessonSegmentResponse;
import com.elingo.learning.lesson.service.LessonService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/lessons")
@RequiredArgsConstructor
@Tag(name = "Lesson Controller")
public class LessonController {

    private final LessonService lessonService;

    @GetMapping
    @Operation(summary = "Get all published lessons with optional filters (cefrLevelIds, tagIds, keyword) and pagination (default 9 items/page, 1-based page)")
    public ApiResponse<PageResponse<LessonResponse>> getAllPublishedLessons(
            @ModelAttribute @Valid GetPublishedLessonsRequest request,
            @PageableDefault(size = 9, sort = {"publishedAt", "id"}, direction = Sort.Direction.DESC) Pageable pageable,
            @CurrentUserId Long userId) {
        PageResponse<LessonResponse> response = lessonService.getAllPublishedLessons(userId, request, pageable);
        return ApiResponse.<PageResponse<LessonResponse>>builder()
                .success(true)
                .data(response)
                .build();
    }

    @GetMapping("/{lessonId}")
    @Operation(summary = "Get lesson detail by id (requires PUBLISHED status)")
    public ApiResponse<LessonDetailResponse> getLessonById(
            @PathVariable @Positive(message = "INVALID_REQUEST") Long lessonId,
            @CurrentUserId Long userId) {
        LessonDetailResponse response = lessonService.getLessonById(userId, lessonId);
        return ApiResponse.<LessonDetailResponse>builder()
                .success(true)
                .data(response)
                .build();
    }

    @GetMapping("/{lessonId}/segments")
    @Operation(summary = "Get all segments of a lesson by id, ordered by startMs ascending")
    public ApiResponse<List<LessonSegmentResponse>> getSegmentsByLessonId(
            @PathVariable @Positive(message = "INVALID_REQUEST") Long lessonId,
            @CurrentUserId Long userId) {
        List<LessonSegmentResponse> response = lessonService.getSegmentsByLessonId(userId, lessonId);
        return ApiResponse.<List<LessonSegmentResponse>>builder()
                .success(true)
                .data(response)
                .build();
    }

    @GetMapping("/slug/{slug}")
    @Operation(summary = "Get lesson detail by slug (requires PUBLISHED status)")
    public ApiResponse<LessonDetailResponse> getLessonBySlug(
            @PathVariable String slug,
            @CurrentUserId Long userId) {
        LessonDetailResponse response = lessonService.getLessonBySlug(userId, slug);
        return ApiResponse.<LessonDetailResponse>builder()
                .success(true)
                .data(response)
                .build();
    }

    @GetMapping("/slug/{slug}/segments")
    @Operation(summary = "Get all segments of a lesson by slug, ordered by startMs ascending")
    public ApiResponse<List<LessonSegmentResponse>> getSegmentsByLessonSlug(
            @PathVariable String slug,
            @CurrentUserId Long userId) {
        List<LessonSegmentResponse> response = lessonService.getSegmentsByLessonSlug(userId, slug);
        return ApiResponse.<List<LessonSegmentResponse>>builder()
                .success(true)
                .data(response)
                .build();
    }
}
