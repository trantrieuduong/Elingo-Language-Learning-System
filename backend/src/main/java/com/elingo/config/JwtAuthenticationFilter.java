package com.elingo.config;

import com.elingo.auth.service.JwtService;
import com.elingo.auth.service.TokenInvalidationService;
import com.elingo.common.dto.ApiResponse;
import com.elingo.common.dto.ErrorDetail;
import com.elingo.common.exception.AppError;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.slf4j.MDC;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.util.AntPathMatcher;
import org.springframework.util.StringUtils;
import org.springframework.web.filter.OncePerRequestFilter;
import tools.jackson.databind.ObjectMapper;

import java.io.IOException;
import java.util.Arrays;
import java.util.List;

@Component
@RequiredArgsConstructor
@Slf4j(topic = "JWT-AUTHENTICATION-FILTER")
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private static final AntPathMatcher PATH_MATCHER = new AntPathMatcher();

    private final JwtService jwtService;
    private final TokenInvalidationService tokenInvalidationService;
    private final ObjectMapper objectMapper;

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = request.getServletPath();
        String method = request.getMethod();

        return SecurityEndpoints.JWT_EXCLUDED_ENDPOINTS.entrySet().stream()
                .anyMatch(entry -> PATH_MATCHER.match(entry.getKey(), path)
                        && Arrays.stream(entry.getValue())
                        .anyMatch(allowedMethod -> allowedMethod.name().equalsIgnoreCase(method)));
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {
        String authHeader = request.getHeader(HttpHeaders.AUTHORIZATION);

        if (StringUtils.hasLength(authHeader) && authHeader.startsWith("Bearer ")) {
            String token = authHeader.substring(7);

            try {
                Claims claims = jwtService.getClaimsJws(token).getBody();
                String tokenType = claims.get("token_type", String.class);
                if (!"ACCESS".equals(tokenType)) {
                    throw new JwtException("Invalid token type");
                }

                Long userId = Long.parseLong(claims.getSubject());
                long issuedAtMillis = JwtService.extractIssuedAtMillis(claims);
                if (tokenInvalidationService.isAccessTokenInvalidated(userId, issuedAtMillis)) {
                    throw new JwtException("Token invalidated");
                }

                String role = claims.get("roles", String.class);
                List<GrantedAuthority> authorities = List.of(new SimpleGrantedAuthority("ROLE_" + role));

                SecurityContext context = SecurityContextHolder.createEmptyContext();
                UsernamePasswordAuthenticationToken authentication = new UsernamePasswordAuthenticationToken(
                        userId, null, authorities
                );
                authentication.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
                context.setAuthentication(authentication);
                SecurityContextHolder.setContext(context);

                MDC.put(RequestLoggingFilter.USER_ID, String.valueOf(userId));
            } catch (JwtException | IllegalArgumentException ex) {
                log.warn("JWT rejected reason={} path={}",
                        ex.getClass().getSimpleName(), request.getRequestURI());

                AppError appError = AppError.UNAUTHENTICATED;

                response.setStatus(appError.getHttpStatusCode().value());
                response.setContentType(MediaType.APPLICATION_JSON_VALUE);

                ApiResponse<?> apiResponse = ApiResponse.builder()
                        .success(false)
                        .message(appError.getMessage())
                        .requestId(MDC.get(RequestLoggingFilter.REQUEST_ID))
                        .errors(List.of(ErrorDetail.builder()
                                .code(appError.getCode())
                                .message(appError.getMessage())
                                .build()))
                        .build();

                response.getWriter().write(objectMapper.writeValueAsString(apiResponse));
                return;
            }
        }

        filterChain.doFilter(request, response);
    }
}
