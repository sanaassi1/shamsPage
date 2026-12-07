package com.shamsprinting.auth.dto;

public record LoginResponse(String accessToken, String tokenType, long expiresInSeconds, String username) {
}
