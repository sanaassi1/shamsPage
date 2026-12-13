package com.shamsprinting.security;

import com.shamsprinting.AbstractPostgresIntegrationTest;
import com.shamsprinting.auth.dto.LoginRequest;
import com.shamsprinting.auth.dto.LoginResponse;
import com.shamsprinting.auth.dto.MeResponse;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.http.*;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class SecurityConfigTest extends AbstractPostgresIntegrationTest {

    @org.springframework.beans.factory.annotation.Autowired
    private TestRestTemplate restTemplate;

    @Value("${app.admin-bootstrap.username}")
    private String bootstrapUsername;

    @Value("${app.admin-bootstrap.password}")
    private String bootstrapPassword;

    @Test
    void loginThenMe_roundTripsSuccessfully() {
        LoginRequest loginRequest = new LoginRequest();
        loginRequest.setUsername(bootstrapUsername);
        loginRequest.setPassword(bootstrapPassword);

        ResponseEntity<LoginResponse> loginResponse =
                restTemplate.postForEntity("/api/auth/login", loginRequest, LoginResponse.class);
        assertThat(loginResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        String token = loginResponse.getBody().accessToken();

        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth(token);
        ResponseEntity<MeResponse> meResponse =
                restTemplate.exchange("/api/auth/me", HttpMethod.GET, new HttpEntity<>(headers), MeResponse.class);

        assertThat(meResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(meResponse.getBody().authenticated()).isTrue();
        assertThat(meResponse.getBody().username()).isEqualTo(bootstrapUsername);
    }

    @Test
    void me_withoutToken_returns401() {
        ResponseEntity<String> response = restTemplate.getForEntity("/api/auth/me", String.class);
        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
    }

    @Test
    void login_withWrongPassword_returns401() {
        LoginRequest loginRequest = new LoginRequest();
        loginRequest.setUsername(bootstrapUsername);
        loginRequest.setPassword("definitely-wrong");

        ResponseEntity<String> response = restTemplate.postForEntity("/api/auth/login", loginRequest, String.class);
        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
    }

    @Test
    void publicCategoriesPath_isNotBlockedBySecurity() {
        // No Category controller exists yet (added in Task 11); this proves the permit-all
        // matcher lets the request through to the dispatcher rather than the auth filter.
        ResponseEntity<String> response = restTemplate.getForEntity("/api/categories", String.class);
        assertThat(response.getStatusCode()).isNotIn(HttpStatus.UNAUTHORIZED, HttpStatus.FORBIDDEN);
    }

    @Test
    void adminCategoriesPath_withoutToken_returns401() {
        ResponseEntity<String> response = restTemplate.getForEntity("/api/admin/categories", String.class);
        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
    }

    @Test
    void adminCategoriesPath_withValidToken_returns200() {
        LoginRequest loginRequest = new LoginRequest();
        loginRequest.setUsername(bootstrapUsername);
        loginRequest.setPassword(bootstrapPassword);
        ResponseEntity<LoginResponse> loginResponse =
                restTemplate.postForEntity("/api/auth/login", loginRequest, LoginResponse.class);
        String token = loginResponse.getBody().accessToken();

        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth(token);
        ResponseEntity<String> response = restTemplate.exchange(
                "/api/admin/categories", HttpMethod.GET, new HttpEntity<>(headers), String.class);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
    }

    @Test
    void health_withoutToken_returnsUp() {
        ResponseEntity<String> response = restTemplate.getForEntity("/actuator/health", String.class);
        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(response.getBody()).contains("\"status\":\"UP\"");
        assertThat(response.getBody()).doesNotContain("\"components\"");
    }

    @Test
    void actuatorEnv_isNotExposed() {
        ResponseEntity<String> response = restTemplate.getForEntity("/actuator/env", String.class);
        assertThat(response.getStatusCode()).isNotEqualTo(HttpStatus.OK);
    }

    @Test
    void changePassword_withoutToken_returns401() {
        ResponseEntity<String> response = restTemplate.postForEntity(
                "/api/auth/change-password",
                new HttpEntity<>("{}", jsonHeaders()),
                String.class);
        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
    }

    private static HttpHeaders jsonHeaders() {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        return headers;
    }
}
