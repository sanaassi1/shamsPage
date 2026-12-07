package com.shamsprinting.common;

import java.time.Instant;
import java.util.List;

public record ApiError(
        Instant timestamp,
        int status,
        String code,
        String message,
        List<ApiFieldError> fieldErrors
) {
    public static ApiError of(int status, String code, String message) {
        return new ApiError(Instant.now(), status, code, message, List.of());
    }

    public static ApiError of(int status, String code, String message, List<ApiFieldError> fieldErrors) {
        return new ApiError(Instant.now(), status, code, message, fieldErrors);
    }
}
