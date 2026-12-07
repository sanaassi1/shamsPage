package com.shamsprinting.security;

import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import org.junit.jupiter.api.Test;

import javax.crypto.SecretKey;
import java.time.Instant;
import java.util.Date;

import static org.assertj.core.api.Assertions.assertThat;

class JwtServiceTest {

    private static final String SECRET =
            "dGhpcy1pcy1hLTMyLWJ5dGUtbG9uZy10ZXN0LXNlY3JldC0xMjM0NTY3ODk=";

    private final JwtService jwtService = new JwtService(SECRET, 30);

    @Test
    void generateToken_canBeParsedBackToSameUsername() {
        String token = jwtService.generateToken("owner");

        assertThat(jwtService.isValid(token)).isTrue();
        assertThat(jwtService.extractUsername(token)).isEqualTo("owner");
    }

    @Test
    void isValid_returnsFalseForGarbageToken() {
        assertThat(jwtService.isValid("not-a-real-token")).isFalse();
    }

    @Test
    void isValid_returnsFalseForExpiredToken() {
        SecretKey key = io.jsonwebtoken.security.Keys.hmacShaKeyFor(Decoders.BASE64.decode(SECRET));
        String expiredToken = Jwts.builder()
                .subject("owner")
                .issuedAt(Date.from(Instant.now().minusSeconds(3600)))
                .expiration(Date.from(Instant.now().minusSeconds(60)))
                .signWith(key, Jwts.SIG.HS256)
                .compact();

        assertThat(jwtService.isValid(expiredToken)).isFalse();
    }

    @Test
    void getTtlSeconds_matchesConfiguredMinutes() {
        assertThat(jwtService.getTtlSeconds()).isEqualTo(30 * 60);
    }
}
