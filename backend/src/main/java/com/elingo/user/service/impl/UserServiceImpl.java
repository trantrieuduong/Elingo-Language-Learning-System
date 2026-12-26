package com.elingo.user.service.impl;

import com.elingo.auth.service.TokenInvalidationService;
import com.elingo.user.dto.projection.NewUserStats;
import com.elingo.user.dto.request.AdminUserSearchRequest;
import com.elingo.user.dto.response.AdminUserResponse;
import com.elingo.common.dto.PageResponse;
import com.elingo.common.enums.StatsGranularity;
import com.elingo.common.exception.AppError;
import com.elingo.common.exception.AppException;
import com.elingo.user.dto.request.ChangePasswordRequest;
import com.elingo.user.dto.request.SetPasswordRequest;
import com.elingo.common.service.EmailService;
import com.elingo.common.service.OtpService;
import com.elingo.common.service.RedisService;
import com.elingo.common.enums.EmailTemplateName;
import com.elingo.common.enums.OtpType;
import com.elingo.user.dto.request.SendOTPUpdateEmailRequest;
import com.elingo.user.dto.request.UpdateEmailRequest;
import com.elingo.user.dto.request.UpdateProfileRequest;
import com.elingo.user.entity.Role;
import com.elingo.user.entity.User;
import com.elingo.user.repository.UserRepository;
import com.elingo.user.repository.specification.UserSpecifications;
import com.elingo.user.service.UserService;
import com.elingo.user.dto.response.ProductTourStatusResponse;
import com.elingo.user.dto.response.UserMeResponse;
import com.elingo.user.mapper.UserMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.elingo.common.event.FileAttachedEvent;
import com.elingo.common.event.FileDeletedEvent;
import com.elingo.file.util.FileKey;
import org.springframework.util.StringUtils;
import org.springframework.context.ApplicationEventPublisher;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.Objects;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
@Slf4j(topic = "USER-SERVICE")
public class UserServiceImpl implements UserService {
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();
    private static final String PRODUCT_TOUR_SEEN_KEY_PREFIX = "user:product_tour_seen:";
    private static final Duration PRODUCT_TOUR_TTL = Duration.ofDays(30);

    private final OtpService otpService;
    private final EmailService emailService;
    private final RedisService redisService;
    private final PasswordEncoder passwordEncoder;
    private final UserRepository userRepository;
    private final UserMapper userMapper;
    private final ApplicationEventPublisher publisher;
    private final TokenInvalidationService tokenInvalidationService;
    
    @Override
    @Transactional
    public void changePassword(Long userId, ChangePasswordRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new AppException(AppError.USER_NOT_FOUND));

        if (!passwordEncoder.matches(request.oldPassword(), user.getPassword())) {
            throw new AppException(AppError.OLD_PASSWORD_INCORRECT);
        }

        if (passwordEncoder.matches(request.newPassword(), user.getPassword())) {
            throw new AppException(AppError.NEW_PASSWORD_SAME_AS_OLD);
        }

        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        user.setPasswordChangedAt(LocalDateTime.now());

        log.info("Password changed userId={}", user.getId());
    }

    @Override
    @Transactional
    public void setPassword(Long userId, SetPasswordRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new AppException(AppError.USER_NOT_FOUND));

        if (user.getPasswordHash() != null) {
            throw new AppException(AppError.PASSWORD_ALREADY_SET);
        }

        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        user.setPasswordChangedAt(LocalDateTime.now());

        log.info("Password set userId={}", userId);
    }

    @Override
    @Transactional(readOnly = true)
    public void sendOTPUpdateEmail(Long userId, SendOTPUpdateEmailRequest request) {
        String newEmail = request.newEmail();
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new AppException(AppError.USER_NOT_FOUND));

        validateEmailForUpdate(user, newEmail);

        String newEmailOtp = otpService.generateAndSaveOtp(OtpType.CHANGE_EMAIL, newEmail);
        emailService.sendEmail(
                newEmail,
                user.getUsername(),
                EmailTemplateName.SEND_OTP,
                newEmailOtp,
                OtpType.CHANGE_EMAIL.getTitle());
        log.info("Update email OTP sent email={} userId={}", newEmail, userId);
    }

    @Override
    @Transactional
    public void updateEmail(Long userId, UpdateEmailRequest request) {
        String newEmail = request.newEmail();
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new AppException(AppError.USER_NOT_FOUND));

        validateEmailForUpdate(user, newEmail);

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new AppException(AppError.PASSWORD_INCORRECT);
        }

        otpService.verifyOtp(OtpType.CHANGE_EMAIL, newEmail, request.newEmailOtp());

        user.setGoogleProviderId(null);
        user.setEmail(newEmail);
        log.info("Email updated email={} userId={}", newEmail, userId);
    }

    private void validateEmailForUpdate(User user, String newEmail) {
        if (user.getPasswordHash() == null) {
            throw new AppException(AppError.PASSWORD_NOT_SET);
        }

        if (user.getEmail().equalsIgnoreCase(newEmail)) {
            throw new AppException(AppError.EMAIL_UNCHANGED);
        }

        if (userRepository.existsByEmail(newEmail)) {
            throw new AppException(AppError.EMAIL_EXISTED);
        }
    }

    @Override
    @Transactional(readOnly = true)
    public UserMeResponse getMyInfo(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new AppException(AppError.USER_NOT_FOUND));
        return userMapper.toUserMeResponse(user);
    }

    @Override
    @Transactional(readOnly = true)
    public Object getUserByIdOrUsername(String targetIdOrUsername, Long currentUserId) {
        User user = resolveTargetUser(targetIdOrUsername)
                .orElseThrow(() -> new AppException(AppError.USER_NOT_FOUND));

        if (Objects.equals(user.getId(), currentUserId)) {
            return userMapper.toUserMeResponse(user);
        }

        return userMapper.toUserPublicResponse(user);
    }

    private Optional<User> resolveTargetUser(String targetUser) {
        String trimmed = targetUser.trim();
        if (trimmed.isEmpty()) {
            return Optional.empty();
        }

        try {
            Long id = Long.parseLong(trimmed);
            return userRepository.findById(id);
        } catch (NumberFormatException ignored) {
            return userRepository.findByUsername(trimmed);
        }
    }

    @Override
    @Transactional
    public UserMeResponse updateProfile(Long userId, UpdateProfileRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new AppException(AppError.USER_NOT_FOUND));

        boolean isUsernameChanged = validateUsernameChange(user, request.username(), userId);

        userMapper.updateUser(user, request);

        if (isUsernameChanged) {
            user.setUsernameChangedAt(LocalDateTime.now());
        }

        updateAvatar(user, request.avatarUrl(), userId);

        return userMapper.toUserMeResponse(user);
    }

    @Override
    @Transactional(readOnly = true)
    public List<NewUserStats> countNewUsers(LocalDateTime from, LocalDateTime to, StatsGranularity granularity) {
        return switch (granularity) {
            case WEEK -> userRepository.countNewUsersByWeek(from, to);
            case MONTH -> userRepository.countNewUsersByMonth(from, to);
            case DAY -> userRepository.countNewUsersByDay(from, to);
        };
    }

    @Override
    @Transactional(readOnly = true)
    public long countTotalUsers() {
        return userRepository.count();
    }

    @Override
    @Transactional(readOnly = true)
    public long countVerifiedUsers() {
        return userRepository.countByIsVerified(true);
    }

    @Override
    @Transactional(readOnly = true)
    public long countActiveUsers() {
        return userRepository.countByIsActive(true);
    }

    @Override
    @Transactional(readOnly = true)
    public long countUsersBefore(LocalDateTime before) {
        return userRepository.countByCreatedAtBefore(before);
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponse<AdminUserResponse> searchUsersForAdmin(AdminUserSearchRequest request, Pageable pageable) {
        Specification<User> spec = UserSpecifications.from(request);
        Page<User> page = userRepository.findAll(spec, pageable);
        return PageResponse.of(page.map(userMapper::toAdminUserResponse));
    }

    @Override
    @Transactional(readOnly = true)
    public AdminUserResponse getById(Long userId) {
        return userMapper.toAdminUserResponse(userRepository
                .findById(userId).orElseThrow(() -> new AppException(AppError.USER_NOT_FOUND))
        );
    }

    @Override
    @Transactional
    public AdminUserResponse lockUser(Long adminId, Long userId, String reason) {
        if (adminId != null && adminId.equals(userId)) {
            throw new AppException(AppError.CANNOT_MODIFY_SELF);
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new AppException(AppError.USER_NOT_FOUND));

        if (Role.ADMIN.equals(user.getRole())) {
            throw new AppException(AppError.CANNOT_MODIFY_ADMIN);
        }

        if (Boolean.FALSE.equals(user.getIsActive())) {
            throw new AppException(AppError.USER_INACTIVE);
        }

        if (reason == null || reason.isBlank()) {
            throw new AppException(AppError.INVALID_REQUEST);
        }

        user.setIsActive(Boolean.FALSE);
        user.setBanReason(reason);
        tokenInvalidationService.invalidateAllUserTokens(user.getId(), "ADMIN_USER_LOCKED");

        log.info("User locked targetUserId={} reason={}", userId, reason);

        return userMapper.toAdminUserResponse(user);
    }

    @Override
    @Transactional
    public AdminUserResponse unlockUser(Long adminId, Long userId) {
        if (adminId != null && adminId.equals(userId)) {
            throw new AppException(AppError.CANNOT_MODIFY_SELF);
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new AppException(AppError.USER_NOT_FOUND));

        if (Role.ADMIN.equals(user.getRole())) {
            throw new AppException(AppError.CANNOT_MODIFY_ADMIN);
        }

        if (Boolean.TRUE.equals(user.getIsActive())) {
            throw new AppException(AppError.USER_ALREADY_ACTIVE);
        }

        user.setIsActive(Boolean.TRUE);
        user.setBanReason(null);

        log.info("User unlocked targetUserId={}", userId);

        return userMapper.toAdminUserResponse(user);
    }

    @Override
    @Transactional
    public AdminUserResponse resetPasswordByAdmin(Long adminId, Long userId) {
        if (adminId != null && adminId.equals(userId)) {
            throw new AppException(AppError.CANNOT_MODIFY_SELF);
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new AppException(AppError.USER_NOT_FOUND));

        if (Role.ADMIN.equals(user.getRole())) {
            throw new AppException(AppError.CANNOT_MODIFY_ADMIN);
        }

        if (Boolean.FALSE.equals(user.getIsActive())) {
            throw new AppException(AppError.USER_INACTIVE);
        }

        String temporaryPassword = generateTemporaryPassword();
        user.setPasswordHash(passwordEncoder.encode(temporaryPassword));
        user.setPasswordChangedAt(LocalDateTime.now());
        tokenInvalidationService.invalidateAllUserTokens(user.getId(), "ADMIN_PASSWORD_RESET");

        emailService.sendAdminResetPasswordEmail(user.getEmail(), user.getUsername(), temporaryPassword);

        log.info("Password reset by admin targetUserId={}", userId);

        return userMapper.toAdminUserResponse(user);
    }

    private String generateTemporaryPassword() {
        final String upper = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
        final String lower = "abcdefghijklmnopqrstuvwxyz";
        final String digits = "0123456789";
        final String specials = "@#$%^&+=!";
        final String all = upper + lower + digits + specials;
        final int length = 12;

        char[] password = new char[length];
        password[0] = upper.charAt(SECURE_RANDOM.nextInt(upper.length()));
        password[1] = lower.charAt(SECURE_RANDOM.nextInt(lower.length()));
        password[2] = digits.charAt(SECURE_RANDOM.nextInt(digits.length()));
        password[3] = specials.charAt(SECURE_RANDOM.nextInt(specials.length()));

        for (int i = 4; i < length; i++) {
            password[i] = all.charAt(SECURE_RANDOM.nextInt(all.length()));
        }

        for (int i = length - 1; i > 0; i--) {
            int j = SECURE_RANDOM.nextInt(i + 1);
            char tmp = password[i];
            password[i] = password[j];
            password[j] = tmp;
        }

        return new String(password);
    }

    private boolean validateUsernameChange(User user, String newUsername, Long userId) {
        if (newUsername.equals(user.getUsername())) {
            return false;
        }

        if (!user.canChangeUsername()) {
            log.warn("Username change rejected due to cooldown userId={} lastChangedAt={}",
                    userId, user.getUsernameChangedAt());
            throw new AppException(AppError.CANNOT_CHANGE_USERNAME_YET);
        }

        if (userRepository.existsByUsername(newUsername)) {
            log.warn("Username change rejected, already exists userId={}", userId);
            throw new AppException(AppError.USERNAME_EXISTED);
        }

        return true;
    }

    private void updateAvatar(User user, String requestAvatarUrl, Long userId) {
        String newKey = StringUtils.hasText(requestAvatarUrl) ? requestAvatarUrl : null;
        String oldKey = user.getAvatarUrl();
        if (Objects.equals(newKey, oldKey)) {
            return;
        }

        String newUploadsKey = null;
        if (newKey != null) {
            requireOwned(newKey, userId);
            newUploadsKey = FileKey.toUploads(newKey);
            if (newUploadsKey.equals(oldKey)) {
                return;
            }
        }

        user.setAvatarUrl(newUploadsKey);
        publishAvatarEvents(newKey, newUploadsKey, oldKey);
    }

    private void publishAvatarEvents(String newKey, String newUploadsKey, String oldKey) {
        if (newUploadsKey != null) {
            publisher.publishEvent(new FileAttachedEvent(newKey, newUploadsKey));
        }

        if (FileKey.isInZone(oldKey, FileKey.UPLOADS_PREFIX)) {
            publisher.publishEvent(new FileDeletedEvent(List.of(oldKey)));
        }
    }

    // Key phải thuộc chính user này
    private void requireOwned(String key, Long userId) {
        if (!FileKey.isOwnedBy(key, userId)) {
            throw new AppException(AppError.FILE_ACCESS_DENIED);
        }
    }

    @Override
    @Transactional(readOnly = true)
    public ProductTourStatusResponse getProductTourStatus(Long userId, String version) {
        String normalizedVersion = normalizeTourVersion(version);
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new AppException(AppError.USER_NOT_FOUND));
        boolean seen = redisService.exists(buildProductTourKey(userId, normalizedVersion));
        return new ProductTourStatusResponse(normalizedVersion, seen, user.getCreatedAt());
    }

    @Override
    public void markProductTourSeen(Long userId, String version) {
        String normalizedVersion = normalizeTourVersion(version);
        redisService.save(buildProductTourKey(userId, normalizedVersion), "1", PRODUCT_TOUR_TTL);
    }

    private String normalizeTourVersion(String version) {
        return StringUtils.hasText(version) ? version.trim() : "v1";
    }

    private String buildProductTourKey(Long userId, String version) {
        return PRODUCT_TOUR_SEEN_KEY_PREFIX + userId + ":" + version;
    }
}
