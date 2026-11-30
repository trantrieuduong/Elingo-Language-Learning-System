package com.elingo.common.enums;

import lombok.Getter;

@Getter
public enum EmailTemplateName {
    SEND_OTP("send_otp"),
    PAYMENT_SUCCESS("payment_success"),
    ADMIN_RESET_PASSWORD("admin_reset_password");

    private final String name;

    EmailTemplateName(String name) {
        this.name = name;
    }
}