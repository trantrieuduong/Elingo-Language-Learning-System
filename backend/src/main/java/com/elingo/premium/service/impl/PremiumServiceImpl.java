package com.elingo.premium.service.impl;

import com.elingo.common.dto.PageResponse;
import com.elingo.common.enums.SystemConfigKey;
import com.elingo.common.exception.AppError;
import com.elingo.common.exception.AppException;
import com.elingo.common.service.RedisService;
import com.elingo.common.service.SystemConfigService;
import com.elingo.premium.dto.PaymentQrInfo;
import com.elingo.premium.dto.request.CreateCheckoutRequest;
import com.elingo.premium.dto.response.CheckoutResponse;
import com.elingo.premium.dto.response.MySubscriptionResponse;
import com.elingo.premium.dto.response.PaymentStatusResponse;
import com.elingo.premium.dto.response.PaymentTransactionResponse;
import com.elingo.premium.dto.response.PremiumPlanResponse;
import com.elingo.premium.entity.PaymentTransaction;
import com.elingo.premium.entity.PaymentTransactionStatus;
import com.elingo.premium.entity.PremiumPlan;
import com.elingo.premium.entity.UserSubscription;
import com.elingo.premium.mapper.PremiumMapper;
import com.elingo.premium.repository.PaymentTransactionRepository;
import com.elingo.premium.repository.PremiumPlanRepository;
import com.elingo.premium.repository.UserSubscriptionRepository;
import com.elingo.premium.service.PaymentQrService;
import com.elingo.premium.service.PremiumService;
import com.elingo.user.entity.User;
import com.elingo.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.ObjectMapper;

import java.time.Duration;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j(topic = "PREMIUM-SERVICE")
public class PremiumServiceImpl implements PremiumService {

    private static final String CHECKOUT_LOCK_PREFIX = "lock:checkout:";
    private static final String CHECKOUT_CACHE_PREFIX = "checkout:result:";
    private static final Duration CHECKOUT_TTL = Duration.ofSeconds(5);
    private static final long LOCK_WAIT_INTERVAL_MS = 100L;
    private static final int LOCK_MAX_WAIT_ATTEMPTS = 30;

    private final PremiumPlanRepository premiumPlanRepository;
    private final PaymentTransactionRepository paymentTransactionRepository;
    private final UserSubscriptionRepository userSubscriptionRepository;
    private final UserRepository userRepository;
    private final PremiumMapper premiumMapper;
    private final PaymentQrService paymentQrService;
    private final SystemConfigService systemConfigService;
    private final RedisService redisService;
    private final ObjectMapper objectMapper;
    private final TransactionTemplate transactionTemplate;

    @Override
    @Transactional(readOnly = true)
    public List<PremiumPlanResponse> getActivePlans() {
        List<PremiumPlan> plans = premiumPlanRepository.findAllByIsActiveTrueOrderByPriceAsc();
        return premiumMapper.toPremiumPlanResponseList(plans);
    }

    @Override
    public CheckoutResponse checkout(Long userId, CreateCheckoutRequest request) {
        String cacheKey = CHECKOUT_CACHE_PREFIX + userId + ":" + request.planId();
        CheckoutResponse cached = getCachedCheckout(cacheKey);
        if (cached != null) {
            return cached;
        }

        String lockKey = CHECKOUT_LOCK_PREFIX + userId;
        String lockToken = UUID.randomUUID().toString();
        if (!redisService.tryLock(lockKey, lockToken, CHECKOUT_TTL)) {
            return waitForConcurrentCheckoutResult(cacheKey);
        }

        try {
            cached = getCachedCheckout(cacheKey);
            if (cached != null) {
                return cached;
            }

            CheckoutResponse response = transactionTemplate.execute(
                    status -> createCheckoutTransaction(userId, request)
            );
            cacheCheckout(cacheKey, response);
            return response;
        } finally {
            redisService.releaseLock(lockKey, lockToken);
        }
    }

    private CheckoutResponse createCheckoutTransaction(Long userId, CreateCheckoutRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new AppException(AppError.USER_NOT_FOUND));

        PremiumPlan plan = premiumPlanRepository.findById(request.planId())
                .orElseThrow(() -> new AppException(AppError.PREMIUM_PLAN_NOT_FOUND));

        if (!Boolean.TRUE.equals(plan.getIsActive())) {
            throw new AppException(AppError.PREMIUM_PLAN_INACTIVE);
        }

        String prefix = systemConfigService.getString(SystemConfigKey.BANK_CODE_PREFIX, "ELGO");
        String refCode = generateUniqueRefCode(prefix);

        PaymentTransaction transaction = PaymentTransaction.builder()
                .user(user)
                .plan(plan)
                .provider(null)
                .amount(plan.getPrice())
                .currency(plan.getCurrency() != null ? plan.getCurrency() : "VND")
                .providerRefCode(refCode)
                .status(PaymentTransactionStatus.PENDING)
                .build();

        transaction = paymentTransactionRepository.save(transaction);
        log.info("Created checkout transaction id={} refCode={} userId={} planId={} amount={}",
                transaction.getId(), refCode, userId, plan.getId(), plan.getPrice());

        PaymentQrInfo qrInfo = paymentQrService.generateQrInfo(
                transaction.getAmount(),
                transaction.getCurrency(),
                refCode
        );

        return new CheckoutResponse(
                transaction.getId(),
                refCode,
                transaction.getAmount(),
                transaction.getCurrency(),
                qrInfo.bankName(),
                qrInfo.bankAccount(),
                qrInfo.bankAccountName(),
                qrInfo.qrCodeUrl(),
                transaction.getCreatedAt()
        );
    }

    private CheckoutResponse getCachedCheckout(String cacheKey) {
        String json = redisService.get(cacheKey);
        if (json == null || json.isBlank()) {
            return null;
        }
        try {
            return objectMapper.readValue(json, CheckoutResponse.class);
        } catch (JacksonException e) {
            log.warn("Failed to deserialize checkout cache key={}: {}", cacheKey, e.getMessage());
            return null;
        }
    }

    private void cacheCheckout(String cacheKey, CheckoutResponse response) {
        try {
            String json = objectMapper.writeValueAsString(response);
            redisService.save(cacheKey, json, CHECKOUT_TTL);
        } catch (JacksonException e) {
            log.warn("Failed to serialize checkout cache key={}: {}", cacheKey, e.getMessage());
        }
    }

    private CheckoutResponse waitForConcurrentCheckoutResult(String cacheKey) {
        for (int attempt = 0; attempt < LOCK_MAX_WAIT_ATTEMPTS; attempt++) {
            try {
                Thread.sleep(LOCK_WAIT_INTERVAL_MS);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                throw new AppException(AppError.CHECKOUT_IN_PROGRESS);
            }
            CheckoutResponse cached = getCachedCheckout(cacheKey);
            if (cached != null) {
                return cached;
            }
        }
        throw new AppException(AppError.CHECKOUT_IN_PROGRESS);
    }

    @Override
    @Transactional(readOnly = true)
    public PaymentStatusResponse getTransactionStatus(Long userId, Long transactionId) {
        PaymentTransaction tx = paymentTransactionRepository.findByIdAndUserId(transactionId, userId)
                .orElseThrow(() -> new AppException(AppError.PAYMENT_TRANSACTION_NOT_FOUND));

        return new PaymentStatusResponse(
                tx.getId(),
                tx.getProviderRefCode(),
                tx.getStatus(),
                tx.getStatus() == PaymentTransactionStatus.SUCCESS,
                tx.getPaidAt(),
                tx.getPlan() != null ? tx.getPlan().getName() : null
        );
    }

    @Override
    @Transactional(readOnly = true)
    public MySubscriptionResponse getMySubscription(Long userId) {
        Optional<UserSubscription> subOpt = userSubscriptionRepository.findFirstByUserIdOrderByCreatedAtDesc(userId);

        if (subOpt.isEmpty()) {
            return new MySubscriptionResponse(null, null, null, null, 0L);
        }

        UserSubscription sub = subOpt.get();
        ZoneId zone = ZoneId.systemDefault();
        LocalDateTime now = LocalDateTime.now(zone);
        long remainingDays = 0L;
        if (sub.getEndAt() != null && sub.getEndAt().isAfter(now)) {
            remainingDays = Duration.between(now.atZone(zone), sub.getEndAt().atZone(zone)).toDays();
        }

        return new MySubscriptionResponse(
                sub.getPlan() != null ? sub.getPlan().getName() : null,
                sub.getStatus(),
                sub.getStartAt(),
                sub.getEndAt(),
                Math.max(0L, remainingDays)
        );
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponse<PaymentTransactionResponse> getMyTransactions(Long userId, Pageable pageable) {
        Page<PaymentTransaction> page = paymentTransactionRepository.findByUserIdOrderByCreatedAtDesc(userId, pageable);
        Page<PaymentTransactionResponse> mapped = page.map(tx -> new PaymentTransactionResponse(
                tx.getId(),
                tx.getProviderRefCode(),
                tx.getPlan() != null ? tx.getPlan().getName() : null,
                tx.getAmount(),
                tx.getCurrency(),
                tx.getStatus(),
                tx.getPaidAt(),
                tx.getCreatedAt()
        ));
        return PageResponse.of(mapped);
    }

    private String generateUniqueRefCode(String prefix) {
        String randomPart = UUID.randomUUID().toString().replace("-", "").substring(0, 10).toUpperCase();
        return prefix + randomPart;
    }
}
