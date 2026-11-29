package com.elingo.premium.controller;

import com.elingo.common.annotation.CurrentUserId;
import com.elingo.common.enums.RateLimitRule;
import com.elingo.common.exception.AppError;
import com.elingo.common.exception.AppException;
import com.elingo.common.exception.GlobalExceptionHandler;
import com.elingo.common.service.RateLimiterService;
import com.elingo.premium.dto.request.CreateCheckoutRequest;
import com.elingo.premium.dto.response.CheckoutResponse;
import com.elingo.premium.dto.response.MySubscriptionResponse;
import com.elingo.premium.dto.response.PaymentStatusResponse;
import com.elingo.premium.dto.response.PremiumPlanResponse;
import com.elingo.premium.entity.PaymentTransactionStatus;
import com.elingo.premium.entity.SubscriptionStatus;
import com.elingo.premium.service.PremiumService;
import tools.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.core.MethodParameter;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.bind.support.WebDataBinderFactory;
import org.springframework.web.context.request.NativeWebRequest;
import org.springframework.web.method.support.HandlerMethodArgumentResolver;
import org.springframework.web.method.support.ModelAndViewContainer;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
@Tag("unit")
@DisplayName("PremiumController")
class PremiumControllerTest {

    private MockMvc mockMvc;

    @Mock
    private PremiumService premiumService;

    @Mock
    private RateLimiterService limiter;

    @InjectMocks
    private PremiumController premiumController;

    private final ObjectMapper objectMapper = new ObjectMapper();

    private static final Long USER_ID = 1L;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.standaloneSetup(premiumController)
                .setControllerAdvice(new GlobalExceptionHandler())
                .setCustomArgumentResolvers(new HandlerMethodArgumentResolver() {
                    @Override
                    public boolean supportsParameter(MethodParameter parameter) {
                        return parameter.hasParameterAnnotation(CurrentUserId.class);
                    }

                    @Override
                    public Object resolveArgument(MethodParameter parameter, ModelAndViewContainer mavContainer,
                            NativeWebRequest webRequest, WebDataBinderFactory binderFactory) {
                        return USER_ID;
                    }
                })
                .build();
    }

    @Nested
    @DisplayName("getActivePlans")
    class GetActivePlans {

        @Test
        @DisplayName("should return active premium plans")
        void shouldReturnActivePlans_whenCalled() throws Exception {
            List<PremiumPlanResponse> plans = List.of(
                    new PremiumPlanResponse(10L, "Pro Monthly", new BigDecimal("99000"), "VND", 30)
            );
            when(premiumService.getActivePlans()).thenReturn(plans);

            mockMvc.perform(get("/premium/plans"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data[0].id").value(10))
                    .andExpect(jsonPath("$.data[0].name").value("Pro Monthly"));
        }
    }

    @Nested
    @DisplayName("checkout")
    class Checkout {

        @Test
        @DisplayName("should check rate limit and return checkout response when request is valid")
        void shouldReturnCheckoutResponse_whenRequestIsValid() throws Exception {
            CreateCheckoutRequest request = new CreateCheckoutRequest(10L);
            CheckoutResponse response = new CheckoutResponse(
                    100L,
                    "ELGO123456",
                    new BigDecimal("99000"),
                    "VND",
                    "MBBank",
                    "0123456789",
                    "ELINGO",
                    "https://vietqr.app/img",
                    LocalDateTime.now()
            );
            when(premiumService.checkout(eq(USER_ID), eq(request))).thenReturn(response);

            mockMvc.perform(post("/premium/checkout")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(request)))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.transactionId").value(100))
                    .andExpect(jsonPath("$.data.providerRefCode").value("ELGO123456"));

            verify(limiter).check(RateLimitRule.CHECKOUT_USER, String.valueOf(USER_ID));
            verify(premiumService).checkout(USER_ID, request);
        }

        @Test
        @DisplayName("should return 429 TOO_MANY_REQUESTS when checkout rate limit is exceeded")
        void shouldReturn429_whenRateLimitExceeded() throws Exception {
            CreateCheckoutRequest request = new CreateCheckoutRequest(10L);
            doThrow(new AppException(AppError.RATE_LIMIT_EXCEEDED))
                    .when(limiter).check(RateLimitRule.CHECKOUT_USER, String.valueOf(USER_ID));

            mockMvc.perform(post("/premium/checkout")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(request)))
                    .andExpect(status().isTooManyRequests())
                    .andExpect(jsonPath("$.success").value(false));

            verify(premiumService, never()).checkout(any(), any());
        }

        @Test
        @DisplayName("should return 409 CONFLICT when another checkout request is still in progress")
        void shouldReturn409_whenCheckoutInProgress() throws Exception {
            CreateCheckoutRequest request = new CreateCheckoutRequest(10L);
            when(premiumService.checkout(USER_ID, request))
                    .thenThrow(new AppException(AppError.CHECKOUT_IN_PROGRESS));

            mockMvc.perform(post("/premium/checkout")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(request)))
                    .andExpect(status().isConflict())
                    .andExpect(jsonPath("$.success").value(false));
        }

        @Test
        @DisplayName("should return 400 BAD_REQUEST when planId is null or non-positive")
        void shouldReturn400_whenPlanIdIsInvalid() throws Exception {
            mockMvc.perform(post("/premium/checkout")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"planId\": 0}"))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.success").value(false));

            verify(limiter, never()).check(any(), any());
            verify(premiumService, never()).checkout(any(), any());
        }
    }

    @Nested
    @DisplayName("getTransactionStatus")
    class GetTransactionStatus {

        @Test
        @DisplayName("should return payment status for user transaction")
        void shouldReturnPaymentStatus_whenFound() throws Exception {
            PaymentStatusResponse response = new PaymentStatusResponse(
                    100L, "ELGO123456", PaymentTransactionStatus.SUCCESS, true, LocalDateTime.now(), "Pro Monthly"
            );
            when(premiumService.getTransactionStatus(USER_ID, 100L)).thenReturn(response);

            mockMvc.perform(get("/premium/transactions/100"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.isSuccess").value(true));
        }
    }

    @Nested
    @DisplayName("getMySubscription")
    class GetMySubscription {

        @Test
        @DisplayName("should return current user subscription")
        void shouldReturnSubscription_whenCalled() throws Exception {
            MySubscriptionResponse response = new MySubscriptionResponse(
                    "Pro Monthly", SubscriptionStatus.ACTIVE, LocalDateTime.now(), LocalDateTime.now().plusDays(30), 30L
            );
            when(premiumService.getMySubscription(USER_ID)).thenReturn(response);

            mockMvc.perform(get("/premium/subscriptions"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.success").value(true))
                    .andExpect(jsonPath("$.data.planName").value("Pro Monthly"));
        }
    }
}
