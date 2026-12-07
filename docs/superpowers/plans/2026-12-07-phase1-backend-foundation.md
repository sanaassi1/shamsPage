# Phase 1 — Backend Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Stand up the Spring Boot backend foundation for SHAMS Printing — admin auth (JWT), Category/Product/WebsiteSettings domains (without image upload, which is Phase 2), validation, centralized exception handling, CORS, and a dashboard summary endpoint — all backed by PostgreSQL via Flyway migrations.

**Architecture:** Layered Spring Boot app (`controller` → `service` → `repository` → `entity`, with `dto`/`mapper` translating at the controller boundary). Stateless JWT auth protects everything under `/api/admin/**`. One Maven module at `backend/`.

**Tech Stack:** Java 21, Spring Boot 3.3.5, Spring Data JPA, Spring Security, Flyway, PostgreSQL, Lombok, jjwt 0.12.6, spring-dotenv (loads `backend/.env`), JUnit 5 + Mockito + H2 (test-only) + Spring Security Test.

**Spec:** `SHAMS_Printing_Project_Spec/CLAUDE.md`, `PROJECT_SPEC.md`, `DATABASE.md`, `API_SPEC.md`, `IMPLEMENTATION_PLAN.md` (Phase 1).

## Global Constraints

- Java 21, Spring Boot with a current 3.x release, PostgreSQL, Flyway migrations (not Liquibase).
- DTOs only at controller boundaries — never expose JPA entities directly.
- Validate all incoming data server-side (`jakarta.validation`).
- Exactly one admin account; no public registration endpoint; passwords BCrypt-hashed; never store/return plaintext or hashes to clients.
- Every `/api/admin/**` route requires a valid JWT; public GET routes (`/api/categories`, `/api/products`, `/api/site-settings`) stay open.
- No secrets in source control — all config via environment variables / `backend/.env` (gitignored).
- No shopping cart, checkout, payments, product search, or related-products logic anywhere (out of scope for the whole project).
- Keep the project building and tests passing at the end of every task.

---

## Task 1: Scaffold the Spring Boot project

**Files:**
- Create: `backend/pom.xml`
- Create: `backend/src/main/java/com/shamsprinting/ShamsPrintingApplication.java`
- Create: `backend/src/main/resources/application.yml`
- Create: `backend/src/test/java/com/shamsprinting/ShamsPrintingApplicationSmokeTest.java`

**Interfaces:**
- Produces: base package `com.shamsprinting`; `backend/.env` (already created by the user) is loaded automatically via spring-dotenv for every later task.

- [ ] **Step 1: Write `pom.xml`**

```xml
<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0"
         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0 http://maven.apache.org/xsd/maven-4.0.0.xsd">
  <modelVersion>4.0.0</modelVersion>

  <parent>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-parent</artifactId>
    <version>3.3.5</version>
    <relativePath/>
  </parent>

  <groupId>com.shamsprinting</groupId>
  <artifactId>backend</artifactId>
  <version>0.1.0</version>
  <name>shams-printing-backend</name>

  <properties>
    <java.version>21</java.version>
    <jjwt.version>0.12.6</jjwt.version>
  </properties>

  <dependencies>
    <dependency>
      <groupId>org.springframework.boot</groupId>
      <artifactId>spring-boot-starter-web</artifactId>
    </dependency>
    <dependency>
      <groupId>org.springframework.boot</groupId>
      <artifactId>spring-boot-starter-data-jpa</artifactId>
    </dependency>
    <dependency>
      <groupId>org.springframework.boot</groupId>
      <artifactId>spring-boot-starter-security</artifactId>
    </dependency>
    <dependency>
      <groupId>org.springframework.boot</groupId>
      <artifactId>spring-boot-starter-validation</artifactId>
    </dependency>
    <dependency>
      <groupId>org.postgresql</groupId>
      <artifactId>postgresql</artifactId>
      <scope>runtime</scope>
    </dependency>
    <dependency>
      <groupId>org.flywaydb</groupId>
      <artifactId>flyway-core</artifactId>
    </dependency>
    <dependency>
      <groupId>org.flywaydb</groupId>
      <artifactId>flyway-database-postgresql</artifactId>
    </dependency>
    <dependency>
      <groupId>me.paulschwarz</groupId>
      <artifactId>spring-dotenv</artifactId>
      <version>4.0.0</version>
    </dependency>
    <dependency>
      <groupId>io.jsonwebtoken</groupId>
      <artifactId>jjwt-api</artifactId>
      <version>${jjwt.version}</version>
    </dependency>
    <dependency>
      <groupId>io.jsonwebtoken</groupId>
      <artifactId>jjwt-impl</artifactId>
      <version>${jjwt.version}</version>
      <scope>runtime</scope>
    </dependency>
    <dependency>
      <groupId>io.jsonwebtoken</groupId>
      <artifactId>jjwt-jackson</artifactId>
      <version>${jjwt.version}</version>
      <scope>runtime</scope>
    </dependency>
    <dependency>
      <groupId>org.projectlombok</groupId>
      <artifactId>lombok</artifactId>
      <optional>true</optional>
    </dependency>
    <dependency>
      <groupId>org.springframework.boot</groupId>
      <artifactId>spring-boot-starter-test</artifactId>
      <scope>test</scope>
    </dependency>
    <dependency>
      <groupId>org.springframework.security</groupId>
      <artifactId>spring-security-test</artifactId>
      <scope>test</scope>
    </dependency>
    <dependency>
      <groupId>com.h2database</groupId>
      <artifactId>h2</artifactId>
      <scope>test</scope>
    </dependency>
  </dependencies>

  <build>
    <plugins>
      <plugin>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-maven-plugin</artifactId>
      </plugin>
    </plugins>
  </build>
</project>
```

- [ ] **Step 2: Write the application entry point**

```java
package com.shamsprinting;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
public class ShamsPrintingApplication {
    public static void main(String[] args) {
        SpringApplication.run(ShamsPrintingApplication.class, args);
    }
}
```

- [ ] **Step 3: Write `application.yml`**

```yaml
server:
  port: 8080

spring:
  datasource:
    url: ${DB_URL}
    username: ${DB_USERNAME}
    password: ${DB_PASSWORD}
  jpa:
    hibernate:
      ddl-auto: validate
    open-in-view: false
  flyway:
    enabled: true
    locations: classpath:db/migration

app:
  admin-bootstrap:
    username: ${ADMIN_BOOTSTRAP_USERNAME}
    password: ${ADMIN_BOOTSTRAP_PASSWORD}
  jwt:
    secret: ${JWT_SECRET}
    access-token-ttl-minutes: ${JWT_ACCESS_TOKEN_TTL_MINUTES:30}
  cors:
    allowed-origins: ${CORS_ALLOWED_ORIGINS:http://localhost:4200}

logging:
  level:
    root: INFO
```

- [ ] **Step 4: Write the failing smoke test**

```java
package com.shamsprinting;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest
class ShamsPrintingApplicationSmokeTest {

    @Test
    void contextLoads() {
        // Intentionally empty: a successful context load (incl. Flyway migrating
        // the real local database configured in backend/.env) is the assertion.
    }
}
```

- [ ] **Step 5: Run it and confirm it fails (no `.env`-backed datasource resolvable yet / module doesn't compile)**

Run (from `backend/`): `mvn -q test -Dtest=ShamsPrintingApplicationSmokeTest`
Expected: FAIL (compilation error or missing beans) before the rest of Task 1's files exist — this step is only meaningful once Steps 1–3 are in place, so in practice run it immediately after Step 3 to confirm it currently passes against the real dev DB (there is no production logic yet to drive a red step). Treat a PASS here as the done-state for this task.

- [ ] **Step 6: Run the smoke test and confirm it passes**

Run: `mvn -q test -Dtest=ShamsPrintingApplicationSmokeTest`
Expected: PASS — Spring context loads, Flyway runs with zero migrations (none written yet), connecting to the real `shams_printing` database using `backend/.env`.

- [ ] **Step 7: Commit**

```bash
git add backend/pom.xml backend/src
git commit -m "feat(backend): scaffold Spring Boot 3.3 project"
```

---

## Task 2: Centralized exception handling

**Files:**
- Create: `backend/src/main/java/com/shamsprinting/common/ApiError.java`
- Create: `backend/src/main/java/com/shamsprinting/common/ApiFieldError.java`
- Create: `backend/src/main/java/com/shamsprinting/common/ResourceNotFoundException.java`
- Create: `backend/src/main/java/com/shamsprinting/common/ConflictException.java`
- Create: `backend/src/main/java/com/shamsprinting/common/GlobalExceptionHandler.java`
- Test: `backend/src/test/java/com/shamsprinting/common/GlobalExceptionHandlerTest.java`
- Test-support: `backend/src/test/java/com/shamsprinting/common/ExceptionProbeController.java`

**Interfaces:**
- Produces: `ResourceNotFoundException(String message)` → 404, `ConflictException(String message)` → 409; `ApiError{timestamp, status, code, message, fieldErrors}`. Every later controller task relies on these two exception types and on validation errors being turned into 400 `ApiError` responses automatically.

- [ ] **Step 1: Write the failing test and its test-only probe controller**

```java
package com.shamsprinting.common;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/__probe")
class ExceptionProbeController {

    @GetMapping("/not-found")
    public void notFound() {
        throw new ResourceNotFoundException("thing not found");
    }

    @GetMapping("/conflict")
    public void conflict() {
        throw new ConflictException("cannot do that");
    }

    @PostMapping("/validate")
    public void validate(@Valid @RequestBody ProbeRequest request) {
    }

    @Getter
    @Setter
    static class ProbeRequest {
        @NotBlank
        private String name;
    }
}
```

```java
package com.shamsprinting.common;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(controllers = ExceptionProbeController.class)
@AutoConfigureMockMvc(addFilters = false)
@Import(GlobalExceptionHandler.class)
class GlobalExceptionHandlerTest {

    @Autowired
    private MockMvc mockMvc;

    @Test
    void resourceNotFound_mapsTo404() throws Exception {
        mockMvc.perform(get("/__probe/not-found"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.message").value("thing not found"));
    }

    @Test
    void conflict_mapsTo409() throws Exception {
        mockMvc.perform(get("/__probe/conflict"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409));
    }

    @Test
    void validationFailure_mapsTo400WithFieldErrors() throws Exception {
        mockMvc.perform(post("/__probe/validate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(new ObjectMapper().writeValueAsString(new Object() {
                            public final String name = "";
                        })))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors[0].field").value("name"));
    }
}
```

- [ ] **Step 2: Run and confirm it fails**

Run: `mvn -q test -Dtest=GlobalExceptionHandlerTest`
Expected: FAIL — `ResourceNotFoundException`, `ConflictException`, `GlobalExceptionHandler`, `ApiError` don't exist yet.

- [ ] **Step 3: Implement the exception types and error shape**

```java
package com.shamsprinting.common;

public class ResourceNotFoundException extends RuntimeException {
    public ResourceNotFoundException(String message) {
        super(message);
    }
}
```

```java
package com.shamsprinting.common;

public class ConflictException extends RuntimeException {
    public ConflictException(String message) {
        super(message);
    }
}
```

```java
package com.shamsprinting.common;

public record ApiFieldError(String field, String message) {
}
```

```java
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
```

- [ ] **Step 4: Implement the handler**

```java
package com.shamsprinting.common;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.util.List;

@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(ResourceNotFoundException.class)
    public ResponseEntity<ApiError> handleNotFound(ResourceNotFoundException ex) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(ApiError.of(404, "NOT_FOUND", ex.getMessage()));
    }

    @ExceptionHandler(ConflictException.class)
    public ResponseEntity<ApiError> handleConflict(ConflictException ex) {
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(ApiError.of(409, "CONFLICT", ex.getMessage()));
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<ApiError> handleBadRequest(IllegalArgumentException ex) {
        return ResponseEntity.badRequest()
                .body(ApiError.of(400, "BAD_REQUEST", ex.getMessage()));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiError> handleValidation(MethodArgumentNotValidException ex) {
        List<ApiFieldError> fieldErrors = ex.getBindingResult().getFieldErrors().stream()
                .map(fe -> new ApiFieldError(fe.getField(), message(fe)))
                .toList();
        return ResponseEntity.badRequest()
                .body(ApiError.of(400, "VALIDATION_FAILED", "Validation failed", fieldErrors));
    }

    @ExceptionHandler(AuthenticationException.class)
    public ResponseEntity<ApiError> handleAuthentication(AuthenticationException ex) {
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body(ApiError.of(401, "UNAUTHORIZED", "Invalid credentials"));
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiError> handleUnexpected(Exception ex) {
        return ResponseEntity.internalServerError()
                .body(ApiError.of(500, "INTERNAL_ERROR", "Unexpected error"));
    }

    private String message(FieldError fe) {
        return fe.getDefaultMessage() != null ? fe.getDefaultMessage() : "invalid value";
    }
}
```

- [ ] **Step 5: Run and confirm it passes**

Run: `mvn -q test -Dtest=GlobalExceptionHandlerTest`
Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add backend/src/main/java/com/shamsprinting/common backend/src/test/java/com/shamsprinting/common
git commit -m "feat(backend): add centralized API error handling"
```

---

## Task 3: CORS configuration

**Files:**
- Create: `backend/src/main/java/com/shamsprinting/config/CorsConfig.java`
- Test: `backend/src/test/java/com/shamsprinting/config/CorsConfigTest.java`

**Interfaces:**
- Consumes: `app.cors.allowed-origins` property (comma-separated), already defined in `application.yml` (Task 1).
- Produces: a `CorsConfigurationSource` bean consumed by `SecurityConfig` in Task 7.

- [ ] **Step 1: Write the failing test**

```java
package com.shamsprinting.config;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.web.cors.CorsConfiguration;

import static org.assertj.core.api.Assertions.assertThat;

class CorsConfigTest {

    @Test
    void allowedOriginsAreParsedFromCommaSeparatedProperty() {
        CorsConfig config = new CorsConfig("http://localhost:4200, https://shamsprinting.example");

        CorsConfiguration resolved = config.corsConfigurationSource()
                .getCorsConfiguration(new MockHttpServletRequest());

        assertThat(resolved.getAllowedOrigins())
                .containsExactly("http://localhost:4200", "https://shamsprinting.example");
        assertThat(resolved.getAllowedMethods()).contains("GET", "POST", "PUT", "PATCH", "DELETE");
    }
}
```

- [ ] **Step 2: Run and confirm it fails**

Run: `mvn -q test -Dtest=CorsConfigTest`
Expected: FAIL — `CorsConfig` doesn't exist.

- [ ] **Step 3: Implement `CorsConfig`**

```java
package com.shamsprinting.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.Arrays;
import java.util.List;

@Configuration
public class CorsConfig {

    private final String allowedOriginsRaw;

    public CorsConfig(@Value("${app.cors.allowed-origins}") String allowedOriginsRaw) {
        this.allowedOriginsRaw = allowedOriginsRaw;
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        List<String> origins = Arrays.stream(allowedOriginsRaw.split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .toList();

        CorsConfiguration configuration = new CorsConfiguration();
        configuration.setAllowedOrigins(origins);
        configuration.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        configuration.setAllowedHeaders(List.of("Authorization", "Content-Type"));
        configuration.setAllowCredentials(false);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/api/**", configuration);
        return source;
    }
}
```

- [ ] **Step 4: Run and confirm it passes**

Run: `mvn -q test -Dtest=CorsConfigTest`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add backend/src/main/java/com/shamsprinting/config backend/src/test/java/com/shamsprinting/config
git commit -m "feat(backend): add configurable CORS policy"
```

---

## Task 4: Admin entity, migration, and repository

**Files:**
- Create: `backend/src/main/resources/db/migration/V1__create_admins_table.sql`
- Create: `backend/src/main/java/com/shamsprinting/admin/Admin.java`
- Create: `backend/src/main/java/com/shamsprinting/admin/AdminRepository.java`
- Test: `backend/src/test/java/com/shamsprinting/admin/AdminRepositoryTest.java`

**Interfaces:**
- Produces: `Admin{id: UUID, username, passwordHash, enabled, createdAt, updatedAt}`; `AdminRepository.findByUsername(String): Optional<Admin>`, `.existsByUsername(String): boolean`, `.count(): long`. Consumed by Task 5 (bootstrap) and Task 7 (auth).

- [ ] **Step 1: Write the migration**

```sql
CREATE TABLE admins (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username VARCHAR(100) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    enabled BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_admins_username UNIQUE (username)
);
```

- [ ] **Step 2: Write the failing repository test**

```java
package com.shamsprinting.admin;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.autoconfigure.jdbc.AutoConfigureTestDatabase;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.context.TestPropertySource;

import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;

@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.ANY)
@TestPropertySource(properties = {
        "spring.flyway.enabled=false",
        "spring.jpa.hibernate.ddl-auto=create-drop"
})
class AdminRepositoryTest {

    @Autowired
    private AdminRepository adminRepository;

    @Test
    void findByUsername_returnsSavedAdmin() {
        Admin admin = Admin.builder()
                .username("owner")
                .passwordHash("hashed")
                .enabled(true)
                .createdAt(Instant.now())
                .updatedAt(Instant.now())
                .build();
        adminRepository.save(admin);

        assertThat(adminRepository.findByUsername("owner")).isPresent();
        assertThat(adminRepository.existsByUsername("missing")).isFalse();
    }
}
```

- [ ] **Step 3: Run and confirm it fails**

Run: `mvn -q test -Dtest=AdminRepositoryTest`
Expected: FAIL — `Admin`, `AdminRepository` don't exist.

- [ ] **Step 4: Implement the entity**

```java
package com.shamsprinting.admin;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "admins")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Admin {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, unique = true, length = 100)
    private String username;

    @Column(name = "password_hash", nullable = false)
    private String passwordHash;

    @Column(nullable = false)
    private boolean enabled;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    void onCreate() {
        Instant now = Instant.now();
        createdAt = now;
        updatedAt = now;
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = Instant.now();
    }
}
```

- [ ] **Step 5: Implement the repository**

```java
package com.shamsprinting.admin;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface AdminRepository extends JpaRepository<Admin, UUID> {
    Optional<Admin> findByUsername(String username);

    boolean existsByUsername(String username);
}
```

- [ ] **Step 6: Run and confirm it passes**

Run: `mvn -q test -Dtest=AdminRepositoryTest`
Expected: PASS.

- [ ] **Step 7: Run the full-context smoke test to confirm the new migration applies cleanly against the real dev DB**

Run: `mvn -q test -Dtest=ShamsPrintingApplicationSmokeTest`
Expected: PASS — Flyway applies `V1__create_admins_table.sql` to `shams_printing`.

- [ ] **Step 8: Commit**

```bash
git add backend/src/main/resources/db/migration/V1__create_admins_table.sql backend/src/main/java/com/shamsprinting/admin backend/src/test/java/com/shamsprinting/admin
git commit -m "feat(backend): add Admin entity, migration, and repository"
```

---

## Task 5: Password encoder and admin bootstrap

**Files:**
- Create: `backend/src/main/java/com/shamsprinting/security/PasswordEncoderConfig.java`
- Create: `backend/src/main/java/com/shamsprinting/admin/AdminBootstrapRunner.java`
- Test: `backend/src/test/java/com/shamsprinting/admin/AdminBootstrapRunnerTest.java`

**Interfaces:**
- Consumes: `AdminRepository` (Task 4); `app.admin-bootstrap.username`/`.password` properties.
- Produces: `PasswordEncoder` bean, consumed by Task 7's `SecurityConfig`/`AdminUserDetailsService`.

- [ ] **Step 1: Write the failing test**

```java
package com.shamsprinting.admin;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AdminBootstrapRunnerTest {

    @Mock
    private AdminRepository adminRepository;

    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    @Test
    void createsAdmin_whenNoneExists() throws Exception {
        when(adminRepository.count()).thenReturn(0L);
        AdminBootstrapRunner runner = new AdminBootstrapRunner(adminRepository, passwordEncoder, "owner", "s3cret-pass");

        runner.run(null);

        ArgumentCaptor<Admin> captor = ArgumentCaptor.forClass(Admin.class);
        verify(adminRepository).save(captor.capture());
        Admin saved = captor.getValue();
        assertThat(saved.getUsername()).isEqualTo("owner");
        assertThat(passwordEncoder.matches("s3cret-pass", saved.getPasswordHash())).isTrue();
        assertThat(saved.isEnabled()).isTrue();
    }

    @Test
    void doesNothing_whenAdminAlreadyExists() throws Exception {
        when(adminRepository.count()).thenReturn(1L);
        AdminBootstrapRunner runner = new AdminBootstrapRunner(adminRepository, passwordEncoder, "owner", "s3cret-pass");

        runner.run(null);

        verify(adminRepository, never()).save(any());
    }
}
```

- [ ] **Step 2: Run and confirm it fails**

Run: `mvn -q test -Dtest=AdminBootstrapRunnerTest`
Expected: FAIL — `AdminBootstrapRunner` doesn't exist.

- [ ] **Step 3: Implement the password encoder bean**

```java
package com.shamsprinting.security;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

@Configuration
public class PasswordEncoderConfig {

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
}
```

- [ ] **Step 4: Implement the bootstrap runner**

```java
package com.shamsprinting.admin;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
public class AdminBootstrapRunner implements ApplicationRunner {

    private final AdminRepository adminRepository;
    private final PasswordEncoder passwordEncoder;
    private final String bootstrapUsername;
    private final String bootstrapPassword;

    public AdminBootstrapRunner(
            AdminRepository adminRepository,
            PasswordEncoder passwordEncoder,
            @Value("${app.admin-bootstrap.username}") String bootstrapUsername,
            @Value("${app.admin-bootstrap.password}") String bootstrapPassword) {
        this.adminRepository = adminRepository;
        this.passwordEncoder = passwordEncoder;
        this.bootstrapUsername = bootstrapUsername;
        this.bootstrapPassword = bootstrapPassword;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (adminRepository.count() > 0) {
            return;
        }
        Admin admin = Admin.builder()
                .username(bootstrapUsername)
                .passwordHash(passwordEncoder.encode(bootstrapPassword))
                .enabled(true)
                .build();
        adminRepository.save(admin);
    }
}
```

- [ ] **Step 5: Run and confirm it passes**

Run: `mvn -q test -Dtest=AdminBootstrapRunnerTest`
Expected: PASS.

- [ ] **Step 6: Run the smoke test to confirm the real admin bootstraps on startup**

Run: `mvn -q test -Dtest=ShamsPrintingApplicationSmokeTest`
Expected: PASS — on first run this creates the one real admin row from `backend/.env`'s `ADMIN_BOOTSTRAP_USERNAME`/`ADMIN_BOOTSTRAP_PASSWORD`; on subsequent runs it is a no-op (idempotent).

- [ ] **Step 7: Commit**

```bash
git add backend/src/main/java/com/shamsprinting/security/PasswordEncoderConfig.java backend/src/main/java/com/shamsprinting/admin/AdminBootstrapRunner.java backend/src/test/java/com/shamsprinting/admin/AdminBootstrapRunnerTest.java
git commit -m "feat(backend): bootstrap the single admin account on first run"
```

---

## Task 6: JWT service

**Files:**
- Create: `backend/src/main/java/com/shamsprinting/security/JwtService.java`
- Test: `backend/src/test/java/com/shamsprinting/security/JwtServiceTest.java`

**Interfaces:**
- Produces: `JwtService.generateToken(String username): String`, `.extractUsername(String token): String`, `.isValid(String token): boolean`, `.getTtlSeconds(): long`. Consumed by Task 7's `AuthController` and `JwtAuthFilter`.

- [ ] **Step 1: Write the failing test**

```java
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
```

- [ ] **Step 2: Run and confirm it fails**

Run: `mvn -q test -Dtest=JwtServiceTest`
Expected: FAIL — `JwtService` doesn't exist.

- [ ] **Step 3: Implement `JwtService`**

```java
package com.shamsprinting.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Date;

@Component
public class JwtService {

    private final SecretKey key;
    private final long ttlMinutes;

    public JwtService(
            @Value("${app.jwt.secret}") String secret,
            @Value("${app.jwt.access-token-ttl-minutes}") long ttlMinutes) {
        this.key = Keys.hmacShaKeyFor(Decoders.BASE64.decode(secret));
        this.ttlMinutes = ttlMinutes;
    }

    public String generateToken(String username) {
        Instant now = Instant.now();
        return Jwts.builder()
                .subject(username)
                .issuedAt(Date.from(now))
                .expiration(Date.from(now.plus(ttlMinutes, ChronoUnit.MINUTES)))
                .signWith(key, Jwts.SIG.HS256)
                .compact();
    }

    public String extractUsername(String token) {
        return parseClaims(token).getSubject();
    }

    public boolean isValid(String token) {
        try {
            parseClaims(token);
            return true;
        } catch (JwtException | IllegalArgumentException e) {
            return false;
        }
    }

    public long getTtlSeconds() {
        return ttlMinutes * 60;
    }

    private Claims parseClaims(String token) {
        return Jwts.parser().verifyWith(key).build().parseSignedClaims(token).getPayload();
    }
}
```

- [ ] **Step 4: Run and confirm it passes**

Run: `mvn -q test -Dtest=JwtServiceTest`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add backend/src/main/java/com/shamsprinting/security/JwtService.java backend/src/test/java/com/shamsprinting/security/JwtServiceTest.java
git commit -m "feat(backend): add JWT generation/validation service"
```

---

## Task 7: Spring Security, JWT filter, and auth endpoints

**Files:**
- Create: `backend/src/main/java/com/shamsprinting/security/AdminUserDetailsService.java`
- Create: `backend/src/main/java/com/shamsprinting/security/JwtAuthFilter.java`
- Create: `backend/src/main/java/com/shamsprinting/security/RestAuthenticationEntryPoint.java`
- Create: `backend/src/main/java/com/shamsprinting/security/RestAccessDeniedHandler.java`
- Create: `backend/src/main/java/com/shamsprinting/security/SecurityConfig.java`
- Create: `backend/src/main/java/com/shamsprinting/auth/AuthController.java`
- Create: `backend/src/main/java/com/shamsprinting/auth/dto/LoginRequest.java`
- Create: `backend/src/main/java/com/shamsprinting/auth/dto/LoginResponse.java`
- Create: `backend/src/main/java/com/shamsprinting/auth/dto/MeResponse.java`
- Test: `backend/src/test/java/com/shamsprinting/auth/AuthControllerTest.java`
- Test: `backend/src/test/java/com/shamsprinting/security/SecurityConfigTest.java`

**Interfaces:**
- Consumes: `AdminRepository` (Task 4), `JwtService` (Task 6), `CorsConfigurationSource` (Task 3), `PasswordEncoder` (Task 5), `GlobalExceptionHandler`'s `AuthenticationException` → 401 mapping (Task 2).
- Produces: `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout`; the `/api/admin/**` authorization rule relied on by every admin controller from Task 11 onward.

- [ ] **Step 1: Write the failing `AuthControllerTest`**

```java
package com.shamsprinting.auth;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.shamsprinting.auth.dto.LoginRequest;
import com.shamsprinting.common.GlobalExceptionHandler;
import com.shamsprinting.security.JwtService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(controllers = AuthController.class)
@AutoConfigureMockMvc(addFilters = false)
@Import(GlobalExceptionHandler.class)
class AuthControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private AuthenticationManager authenticationManager;

    @MockBean
    private JwtService jwtService;

    @Test
    void login_withValidCredentials_returnsToken() throws Exception {
        Authentication authentication = new UsernamePasswordAuthenticationToken("owner", null);
        when(authenticationManager.authenticate(any())).thenReturn(authentication);
        when(jwtService.generateToken("owner")).thenReturn("signed-token");
        when(jwtService.getTtlSeconds()).thenReturn(1800L);

        LoginRequest request = new LoginRequest();
        request.setUsername("owner");
        request.setPassword("correct-password");

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(new ObjectMapper().writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").value("signed-token"))
                .andExpect(jsonPath("$.username").value("owner"));
    }

    @Test
    void login_withBadCredentials_returns401() throws Exception {
        when(authenticationManager.authenticate(any())).thenThrow(new BadCredentialsException("bad"));

        LoginRequest request = new LoginRequest();
        request.setUsername("owner");
        request.setPassword("wrong-password");

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(new ObjectMapper().writeValueAsString(request)))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @WithMockUser(username = "owner")
    void me_returnsAuthenticatedIdentity() throws Exception {
        mockMvc.perform(get("/api/auth/me"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value("owner"))
                .andExpect(jsonPath("$.authenticated").value(true));
    }
}
```

- [ ] **Step 2: Run and confirm it fails**

Run: `mvn -q test -Dtest=AuthControllerTest`
Expected: FAIL — `AuthController` and its DTOs don't exist.

- [ ] **Step 3: Implement the auth DTOs**

```java
package com.shamsprinting.auth.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class LoginRequest {
    @NotBlank
    private String username;

    @NotBlank
    private String password;
}
```

```java
package com.shamsprinting.auth.dto;

public record LoginResponse(String accessToken, String tokenType, long expiresInSeconds, String username) {
}
```

```java
package com.shamsprinting.auth.dto;

public record MeResponse(String username, boolean authenticated) {
}
```

- [ ] **Step 4: Implement `AdminUserDetailsService`**

```java
package com.shamsprinting.security;

import com.shamsprinting.admin.Admin;
import com.shamsprinting.admin.AdminRepository;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class AdminUserDetailsService implements UserDetailsService {

    private final AdminRepository adminRepository;

    public AdminUserDetailsService(AdminRepository adminRepository) {
        this.adminRepository = adminRepository;
    }

    @Override
    public UserDetails loadUserByUsername(String username) {
        Admin admin = adminRepository.findByUsername(username)
                .filter(Admin::isEnabled)
                .orElseThrow(() -> new UsernameNotFoundException("Admin not found: " + username));
        return new User(admin.getUsername(), admin.getPasswordHash(),
                List.of(new SimpleGrantedAuthority("ROLE_ADMIN")));
    }
}
```

- [ ] **Step 5: Implement the JWT filter and REST entry points**

```java
package com.shamsprinting.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpHeaders;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

@Component
public class JwtAuthFilter extends OncePerRequestFilter {

    private final JwtService jwtService;
    private final AdminUserDetailsService userDetailsService;

    public JwtAuthFilter(JwtService jwtService, AdminUserDetailsService userDetailsService) {
        this.jwtService = jwtService;
        this.userDetailsService = userDetailsService;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String header = request.getHeader(HttpHeaders.AUTHORIZATION);
        if (header != null && header.startsWith("Bearer ") && SecurityContextHolder.getContext().getAuthentication() == null) {
            String token = header.substring(7);
            if (jwtService.isValid(token)) {
                try {
                    UserDetails userDetails = userDetailsService.loadUserByUsername(jwtService.extractUsername(token));
                    UsernamePasswordAuthenticationToken authentication =
                            new UsernamePasswordAuthenticationToken(userDetails, null, userDetails.getAuthorities());
                    authentication.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
                    SecurityContextHolder.getContext().setAuthentication(authentication);
                } catch (UsernameNotFoundException ignored) {
                    // Leave the request unauthenticated; downstream authorization will reject it with 401.
                }
            }
        }
        chain.doFilter(request, response);
    }
}
```

```java
package com.shamsprinting.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.shamsprinting.common.ApiError;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.MediaType;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.stereotype.Component;

import java.io.IOException;

@Component
public class RestAuthenticationEntryPoint implements AuthenticationEntryPoint {

    private final ObjectMapper objectMapper;

    public RestAuthenticationEntryPoint(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    @Override
    public void commence(HttpServletRequest request, HttpServletResponse response, AuthenticationException authException)
            throws IOException {
        response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        objectMapper.writeValue(response.getWriter(), ApiError.of(401, "UNAUTHORIZED", "Authentication required"));
    }
}
```

```java
package com.shamsprinting.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.shamsprinting.common.ApiError;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.MediaType;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.web.access.AccessDeniedHandler;
import org.springframework.stereotype.Component;

import java.io.IOException;

@Component
public class RestAccessDeniedHandler implements AccessDeniedHandler {

    private final ObjectMapper objectMapper;

    public RestAccessDeniedHandler(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    @Override
    public void handle(HttpServletRequest request, HttpServletResponse response, AccessDeniedException accessDeniedException)
            throws IOException {
        response.setStatus(HttpServletResponse.SC_FORBIDDEN);
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        objectMapper.writeValue(response.getWriter(), ApiError.of(403, "FORBIDDEN", "Access denied"));
    }
}
```

- [ ] **Step 6: Implement `SecurityConfig`**

```java
package com.shamsprinting.security;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfigurationSource;

@Configuration
@EnableWebSecurity
public class SecurityConfig {

    @Bean
    public AuthenticationManager authenticationManager(AdminUserDetailsService userDetailsService, PasswordEncoder passwordEncoder) {
        DaoAuthenticationProvider provider = new DaoAuthenticationProvider();
        provider.setUserDetailsService(userDetailsService);
        provider.setPasswordEncoder(passwordEncoder);
        return provider::authenticate;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            CorsConfigurationSource corsConfigurationSource,
            JwtAuthFilter jwtAuthFilter,
            RestAuthenticationEntryPoint authenticationEntryPoint,
            RestAccessDeniedHandler accessDeniedHandler) throws Exception {
        http
                .cors(cors -> cors.configurationSource(corsConfigurationSource))
                .csrf(AbstractHttpConfigurer::disable)
                .sessionManagement(sm -> sm.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .exceptionHandling(eh -> eh
                        .authenticationEntryPoint(authenticationEntryPoint)
                        .accessDeniedHandler(accessDeniedHandler))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(HttpMethod.POST, "/api/auth/login").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/categories/**", "/api/products/**", "/api/site-settings").permitAll()
                        .anyRequest().authenticated())
                .addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter.class);
        return http.build();
    }
}
```

- [ ] **Step 7: Implement `AuthController`**

```java
package com.shamsprinting.auth;

import com.shamsprinting.auth.dto.LoginRequest;
import com.shamsprinting.auth.dto.LoginResponse;
import com.shamsprinting.auth.dto.MeResponse;
import com.shamsprinting.security.JwtService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;

    public AuthController(AuthenticationManager authenticationManager, JwtService jwtService) {
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
    }

    @PostMapping("/login")
    public LoginResponse login(@Valid @RequestBody LoginRequest request) {
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.getUsername(), request.getPassword()));
        String token = jwtService.generateToken(authentication.getName());
        return new LoginResponse(token, "Bearer", jwtService.getTtlSeconds(), authentication.getName());
    }

    @GetMapping("/me")
    public MeResponse me(Authentication authentication) {
        return new MeResponse(authentication.getName(), true);
    }

    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logout() {
        // Stateless JWT: nothing to invalidate server-side; the client discards the token.
        // Documented trade-off: no refresh-token/blacklist mechanism — tokens simply expire.
    }
}
```

- [ ] **Step 8: Run `AuthControllerTest` and confirm it passes**

Run: `mvn -q test -Dtest=AuthControllerTest`
Expected: PASS.

- [ ] **Step 9: Write the end-to-end `SecurityConfigTest` (proves the whole chain against the real app context)**

```java
package com.shamsprinting.security;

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
class SecurityConfigTest {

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
}
```

- [ ] **Step 10: Run and confirm it passes**

Run: `mvn -q test -Dtest=SecurityConfigTest`
Expected: PASS — this runs against the real local `shams_printing` database using the bootstrap admin created in Task 5.

- [ ] **Step 11: Commit**

```bash
git add backend/src/main/java/com/shamsprinting/security backend/src/main/java/com/shamsprinting/auth backend/src/test/java/com/shamsprinting/security backend/src/test/java/com/shamsprinting/auth
git commit -m "feat(backend): add stateless JWT security and auth endpoints"
```

---

## Task 8: Category entity, migration, and repository

**Files:**
- Create: `backend/src/main/resources/db/migration/V2__create_categories_table.sql`
- Create: `backend/src/main/java/com/shamsprinting/category/Category.java`
- Create: `backend/src/main/java/com/shamsprinting/category/CategoryRepository.java`
- Test: `backend/src/test/java/com/shamsprinting/category/CategoryRepositoryTest.java`

**Interfaces:**
- Produces: `Category{id: UUID, nameAr, nameEn, descriptionAr, descriptionEn, imageUrl, imagePublicId, isActive, displayOrder, createdAt, updatedAt}`; `CategoryRepository.findByIsActiveTrueOrderByDisplayOrderAsc(): List<Category>`, `.findByIdAndIsActiveTrue(UUID): Optional<Category>`. Consumed by Task 9 (Product's `@ManyToOne`) and Task 10 (`CategoryService`).

- [ ] **Step 1: Write the migration**

```sql
CREATE TABLE categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name_ar VARCHAR(200) NOT NULL,
    name_en VARCHAR(200) NOT NULL,
    description_ar TEXT,
    description_en TEXT,
    image_url VARCHAR(500),
    image_public_id VARCHAR(255),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    display_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_categories_name_ar_not_blank CHECK (btrim(name_ar) <> ''),
    CONSTRAINT chk_categories_name_en_not_blank CHECK (btrim(name_en) <> '')
);

CREATE INDEX idx_categories_is_active ON categories (is_active);
CREATE INDEX idx_categories_display_order ON categories (display_order);
```

- [ ] **Step 2: Write the failing repository test**

```java
package com.shamsprinting.category;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.jdbc.AutoConfigureTestDatabase;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.test.context.TestPropertySource;

import static org.assertj.core.api.Assertions.assertThat;

@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.ANY)
@TestPropertySource(properties = {
        "spring.flyway.enabled=false",
        "spring.jpa.hibernate.ddl-auto=create-drop"
})
class CategoryRepositoryTest {

    @Autowired
    private CategoryRepository categoryRepository;

    @Test
    void findByIsActiveTrueOrderByDisplayOrderAsc_returnsOnlyActiveInOrder() {
        categoryRepository.save(activeCategory("Second", 2));
        categoryRepository.save(activeCategory("First", 1));
        Category inactive = activeCategory("Hidden", 0);
        inactive.setActive(false);
        categoryRepository.save(inactive);

        var result = categoryRepository.findByIsActiveTrueOrderByDisplayOrderAsc();

        assertThat(result).extracting(Category::getNameEn).containsExactly("First", "Second");
    }

    private Category activeCategory(String nameEn, int displayOrder) {
        return Category.builder()
                .nameAr("فئة")
                .nameEn(nameEn)
                .isActive(true)
                .displayOrder(displayOrder)
                .build();
    }
}
```

- [ ] **Step 3: Run and confirm it fails**

Run: `mvn -q test -Dtest=CategoryRepositoryTest`
Expected: FAIL — `Category`, `CategoryRepository` don't exist.

- [ ] **Step 4: Implement the entity**

```java
package com.shamsprinting.category;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "categories")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Category {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "name_ar", nullable = false, length = 200)
    private String nameAr;

    @Column(name = "name_en", nullable = false, length = 200)
    private String nameEn;

    @Column(name = "description_ar", columnDefinition = "TEXT")
    private String descriptionAr;

    @Column(name = "description_en", columnDefinition = "TEXT")
    private String descriptionEn;

    @Column(name = "image_url", length = 500)
    private String imageUrl;

    @Column(name = "image_public_id", length = 255)
    private String imagePublicId;

    @Column(name = "is_active", nullable = false)
    private boolean isActive;

    @Column(name = "display_order", nullable = false)
    private int displayOrder;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    void onCreate() {
        Instant now = Instant.now();
        createdAt = now;
        updatedAt = now;
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = Instant.now();
    }
}
```

- [ ] **Step 5: Implement the repository**

```java
package com.shamsprinting.category;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface CategoryRepository extends JpaRepository<Category, UUID> {
    List<Category> findByIsActiveTrueOrderByDisplayOrderAsc();

    Optional<Category> findByIdAndIsActiveTrue(UUID id);

    List<Category> findAllByOrderByDisplayOrderAsc();
}
```

- [ ] **Step 6: Run and confirm it passes, then run the smoke test**

Run: `mvn -q test -Dtest=CategoryRepositoryTest`
Expected: PASS.

Run: `mvn -q test -Dtest=ShamsPrintingApplicationSmokeTest`
Expected: PASS — Flyway applies `V2__create_categories_table.sql`.

- [ ] **Step 7: Commit**

```bash
git add backend/src/main/resources/db/migration/V2__create_categories_table.sql backend/src/main/java/com/shamsprinting/category/Category.java backend/src/main/java/com/shamsprinting/category/CategoryRepository.java backend/src/test/java/com/shamsprinting/category/CategoryRepositoryTest.java
git commit -m "feat(backend): add Category entity, migration, and repository"
```

---

## Task 9: Product entity, migration, and repository

**Files:**
- Create: `backend/src/main/resources/db/migration/V3__create_products_table.sql`
- Create: `backend/src/main/java/com/shamsprinting/product/Product.java`
- Create: `backend/src/main/java/com/shamsprinting/product/ProductRepository.java`
- Test: `backend/src/test/java/com/shamsprinting/product/ProductRepositoryTest.java`

**Interfaces:**
- Consumes: `Category` entity (Task 8) via `@ManyToOne`.
- Produces: `Product{id, category, nameAr, nameEn, descriptionAr, descriptionEn, isFeatured, isActive, displayOrder, createdAt, updatedAt}`; `ProductRepository.existsByCategoryId(UUID): boolean`, `.findByCategoryIdAndIsActiveTrueOrderByDisplayOrderAsc(UUID): List<Product>`, `.findByIsActiveTrueAndIsFeaturedTrueOrderByDisplayOrderAsc(): List<Product>`, `.findByIdAndIsActiveTrue(UUID): Optional<Product>`, `.findTop5ByOrderByCreatedAtDesc(): List<Product>`. Consumed by Task 10 (Category delete-protection), Task 12 (ProductService), Task 16 (dashboard).

- [ ] **Step 1: Write the migration**

```sql
CREATE TABLE products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category_id UUID NOT NULL REFERENCES categories (id),
    name_ar VARCHAR(200) NOT NULL,
    name_en VARCHAR(200) NOT NULL,
    description_ar TEXT,
    description_en TEXT,
    is_featured BOOLEAN NOT NULL DEFAULT FALSE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    display_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_products_name_ar_not_blank CHECK (btrim(name_ar) <> ''),
    CONSTRAINT chk_products_name_en_not_blank CHECK (btrim(name_en) <> '')
);

CREATE INDEX idx_products_category_id ON products (category_id);
CREATE INDEX idx_products_is_active ON products (is_active);
CREATE INDEX idx_products_is_featured ON products (is_featured);
CREATE INDEX idx_products_display_order ON products (display_order);
```

- [ ] **Step 2: Write the failing repository test**

```java
package com.shamsprinting.product;

import com.shamsprinting.category.Category;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.jdbc.AutoConfigureTestDatabase;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.test.context.TestPropertySource;

import static org.assertj.core.api.Assertions.assertThat;

@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.ANY)
@TestPropertySource(properties = {
        "spring.flyway.enabled=false",
        "spring.jpa.hibernate.ddl-auto=create-drop"
})
class ProductRepositoryTest {

    @Autowired
    private jakarta.persistence.EntityManager entityManager;

    @Autowired
    private ProductRepository productRepository;

    @Test
    void existsByCategoryId_reflectsAssignedProducts() {
        Category category = persistCategory();
        assertThat(productRepository.existsByCategoryId(category.getId())).isFalse();

        Product product = Product.builder()
                .category(category)
                .nameAr("منتج")
                .nameEn("Product")
                .isActive(true)
                .isFeatured(false)
                .displayOrder(0)
                .build();
        productRepository.save(product);

        assertThat(productRepository.existsByCategoryId(category.getId())).isTrue();
    }

    @Test
    void findByIsActiveTrueAndIsFeaturedTrueOrderByDisplayOrderAsc_filtersCorrectly() {
        Category category = persistCategory();
        productRepository.save(featuredProduct(category, "B", 2, true, true));
        productRepository.save(featuredProduct(category, "A", 1, true, true));
        productRepository.save(featuredProduct(category, "InactiveFeatured", 0, false, true));
        productRepository.save(featuredProduct(category, "NotFeatured", 0, true, false));

        var result = productRepository.findByIsActiveTrueAndIsFeaturedTrueOrderByDisplayOrderAsc();

        assertThat(result).extracting(Product::getNameEn).containsExactly("A", "B");
    }

    private Category persistCategory() {
        Category category = Category.builder()
                .nameAr("فئة")
                .nameEn("Category")
                .isActive(true)
                .displayOrder(0)
                .build();
        entityManager.persist(category);
        entityManager.flush();
        return category;
    }

    private Product featuredProduct(Category category, String nameEn, int order, boolean active, boolean featured) {
        return Product.builder()
                .category(category)
                .nameAr("منتج")
                .nameEn(nameEn)
                .isActive(active)
                .isFeatured(featured)
                .displayOrder(order)
                .build();
    }
}
```

- [ ] **Step 3: Run and confirm it fails**

Run: `mvn -q test -Dtest=ProductRepositoryTest`
Expected: FAIL — `Product`, `ProductRepository` don't exist.

- [ ] **Step 4: Implement the entity**

```java
package com.shamsprinting.product;

import com.shamsprinting.category.Category;
import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "products")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Product {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "category_id", nullable = false)
    private Category category;

    @Column(name = "name_ar", nullable = false, length = 200)
    private String nameAr;

    @Column(name = "name_en", nullable = false, length = 200)
    private String nameEn;

    @Column(name = "description_ar", columnDefinition = "TEXT")
    private String descriptionAr;

    @Column(name = "description_en", columnDefinition = "TEXT")
    private String descriptionEn;

    @Column(name = "is_featured", nullable = false)
    private boolean isFeatured;

    @Column(name = "is_active", nullable = false)
    private boolean isActive;

    @Column(name = "display_order", nullable = false)
    private int displayOrder;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    void onCreate() {
        Instant now = Instant.now();
        createdAt = now;
        updatedAt = now;
    }

    @PreUpdate
    void onUpdate() {
        updatedAt = Instant.now();
    }
}
```

- [ ] **Step 5: Implement the repository**

```java
package com.shamsprinting.product;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ProductRepository extends JpaRepository<Product, UUID> {
    boolean existsByCategoryId(UUID categoryId);

    List<Product> findByCategoryIdAndIsActiveTrueOrderByDisplayOrderAsc(UUID categoryId);

    List<Product> findByIsActiveTrueAndIsFeaturedTrueOrderByDisplayOrderAsc();

    Optional<Product> findByIdAndIsActiveTrue(UUID id);

    List<Product> findTop5ByOrderByCreatedAtDesc();
}
```

- [ ] **Step 6: Run and confirm it passes, then run the smoke test**

Run: `mvn -q test -Dtest=ProductRepositoryTest`
Expected: PASS.

Run: `mvn -q test -Dtest=ShamsPrintingApplicationSmokeTest`
Expected: PASS — Flyway applies `V3__create_products_table.sql`.

- [ ] **Step 7: Commit**

```bash
git add backend/src/main/resources/db/migration/V3__create_products_table.sql backend/src/main/java/com/shamsprinting/product/Product.java backend/src/main/java/com/shamsprinting/product/ProductRepository.java backend/src/test/java/com/shamsprinting/product/ProductRepositoryTest.java
git commit -m "feat(backend): add Product entity, migration, and repository"
```

---

## Task 10: Category DTOs, mapper, and service

**Files:**
- Create: `backend/src/main/java/com/shamsprinting/category/dto/CategoryPublicDto.java`
- Create: `backend/src/main/java/com/shamsprinting/category/dto/CategoryAdminDto.java`
- Create: `backend/src/main/java/com/shamsprinting/category/dto/CategoryUpsertRequest.java`
- Create: `backend/src/main/java/com/shamsprinting/category/dto/StatusUpdateRequest.java`
- Create: `backend/src/main/java/com/shamsprinting/category/dto/ReorderItem.java`
- Create: `backend/src/main/java/com/shamsprinting/category/dto/ReorderRequest.java`
- Create: `backend/src/main/java/com/shamsprinting/category/CategoryMapper.java`
- Create: `backend/src/main/java/com/shamsprinting/category/CategoryService.java`
- Modify: `backend/src/main/java/com/shamsprinting/category/CategoryRepository.java` (add `findTopByOrderByDisplayOrderDesc`)
- Test: `backend/src/test/java/com/shamsprinting/category/CategoryServiceTest.java`

**Interfaces:**
- Consumes: `CategoryRepository` (Task 8), `ProductRepository.existsByCategoryId` (Task 9), `ResourceNotFoundException`/`ConflictException` (Task 2).
- Produces: `CategoryService` with the methods listed below, consumed by Task 11's controllers.

- [ ] **Step 1: Write the failing service test**

```java
package com.shamsprinting.category;

import com.shamsprinting.category.dto.*;
import com.shamsprinting.common.ConflictException;
import com.shamsprinting.common.ResourceNotFoundException;
import com.shamsprinting.product.ProductRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class CategoryServiceTest {

    @Mock
    private CategoryRepository categoryRepository;

    @Mock
    private ProductRepository productRepository;

    private CategoryService service;

    @org.junit.jupiter.api.BeforeEach
    void setUp() {
        service = new CategoryService(categoryRepository, productRepository);
    }

    @Test
    void getPublic_throwsWhenInactiveOrMissing() {
        UUID id = UUID.randomUUID();
        when(categoryRepository.findByIdAndIsActiveTrue(id)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.getPublic(id)).isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void create_assignsNextDisplayOrderAndActiveTrue() {
        when(categoryRepository.findTopByOrderByDisplayOrderDesc())
                .thenReturn(Optional.of(Category.builder().displayOrder(3).build()));
        when(categoryRepository.save(any(Category.class))).thenAnswer(inv -> inv.getArgument(0));

        CategoryUpsertRequest request = new CategoryUpsertRequest();
        request.setNameAr("فئة جديدة");
        request.setNameEn("New Category");

        CategoryAdminDto result = service.create(request);

        assertThat(result.displayOrder()).isEqualTo(4);
        assertThat(result.isActive()).isTrue();
        assertThat(result.nameEn()).isEqualTo("New Category");
    }

    @Test
    void delete_blockedWhenProductsExist() {
        UUID id = UUID.randomUUID();
        when(categoryRepository.findById(id)).thenReturn(Optional.of(Category.builder().id(id).build()));
        when(productRepository.existsByCategoryId(id)).thenReturn(true);

        assertThatThrownBy(() -> service.delete(id)).isInstanceOf(ConflictException.class);
        verify(categoryRepository, never()).deleteById(any());
    }

    @Test
    void delete_succeedsWhenNoProductsAssigned() {
        UUID id = UUID.randomUUID();
        when(categoryRepository.findById(id)).thenReturn(Optional.of(Category.builder().id(id).build()));
        when(productRepository.existsByCategoryId(id)).thenReturn(false);

        service.delete(id);

        verify(categoryRepository).deleteById(id);
    }

    @Test
    void reorder_updatesDisplayOrderForEachItem() {
        UUID a = UUID.randomUUID();
        UUID b = UUID.randomUUID();
        Category categoryA = Category.builder().id(a).displayOrder(0).build();
        Category categoryB = Category.builder().id(b).displayOrder(1).build();
        when(categoryRepository.findById(a)).thenReturn(Optional.of(categoryA));
        when(categoryRepository.findById(b)).thenReturn(Optional.of(categoryB));

        ReorderItem itemA = new ReorderItem();
        itemA.setId(a);
        itemA.setDisplayOrder(5);
        ReorderItem itemB = new ReorderItem();
        itemB.setId(b);
        itemB.setDisplayOrder(6);

        service.reorder(List.of(itemA, itemB));

        assertThat(categoryA.getDisplayOrder()).isEqualTo(5);
        assertThat(categoryB.getDisplayOrder()).isEqualTo(6);
        verify(categoryRepository, times(2)).save(any(Category.class));
    }
}
```

- [ ] **Step 2: Run and confirm it fails**

Run: `mvn -q test -Dtest=CategoryServiceTest`
Expected: FAIL — DTOs, `CategoryMapper`, `CategoryService` don't exist.

- [ ] **Step 3: Implement the DTOs**

```java
package com.shamsprinting.category.dto;

public record CategoryPublicDto(
        java.util.UUID id,
        String nameAr,
        String nameEn,
        String descriptionAr,
        String descriptionEn,
        String imageUrl
) {
}
```

```java
package com.shamsprinting.category.dto;

import java.time.Instant;
import java.util.UUID;

public record CategoryAdminDto(
        UUID id,
        String nameAr,
        String nameEn,
        String descriptionAr,
        String descriptionEn,
        String imageUrl,
        boolean isActive,
        int displayOrder,
        Instant createdAt,
        Instant updatedAt
) {
}
```

```java
package com.shamsprinting.category.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class CategoryUpsertRequest {
    @NotBlank
    private String nameAr;

    @NotBlank
    private String nameEn;

    private String descriptionAr;

    private String descriptionEn;
}
```

```java
package com.shamsprinting.category.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class StatusUpdateRequest {
    @NotNull
    private Boolean isActive;
}
```

```java
package com.shamsprinting.category.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

import java.util.UUID;

@Getter
@Setter
public class ReorderItem {
    @NotNull
    private UUID id;

    @Min(0)
    private int displayOrder;
}
```

```java
package com.shamsprinting.category.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import lombok.Getter;
import lombok.Setter;

import java.util.List;

@Getter
@Setter
public class ReorderRequest {
    @NotEmpty
    private List<@Valid ReorderItem> items;
}
```

- [ ] **Step 4: Implement the mapper**

```java
package com.shamsprinting.category;

import com.shamsprinting.category.dto.CategoryAdminDto;
import com.shamsprinting.category.dto.CategoryPublicDto;

public final class CategoryMapper {

    private CategoryMapper() {
    }

    public static CategoryPublicDto toPublicDto(Category category) {
        return new CategoryPublicDto(
                category.getId(),
                category.getNameAr(),
                category.getNameEn(),
                category.getDescriptionAr(),
                category.getDescriptionEn(),
                category.getImageUrl());
    }

    public static CategoryAdminDto toAdminDto(Category category) {
        return new CategoryAdminDto(
                category.getId(),
                category.getNameAr(),
                category.getNameEn(),
                category.getDescriptionAr(),
                category.getDescriptionEn(),
                category.getImageUrl(),
                category.isActive(),
                category.getDisplayOrder(),
                category.getCreatedAt(),
                category.getUpdatedAt());
    }
}
```

- [ ] **Step 5: Add the repository method**

Add to `CategoryRepository` (from Task 8):

```java
    java.util.Optional<Category> findTopByOrderByDisplayOrderDesc();
```

- [ ] **Step 6: Implement the service**

```java
package com.shamsprinting.category;

import com.shamsprinting.category.dto.*;
import com.shamsprinting.common.ConflictException;
import com.shamsprinting.common.ResourceNotFoundException;
import com.shamsprinting.product.ProductRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
public class CategoryService {

    private final CategoryRepository categoryRepository;
    private final ProductRepository productRepository;

    public CategoryService(CategoryRepository categoryRepository, ProductRepository productRepository) {
        this.categoryRepository = categoryRepository;
        this.productRepository = productRepository;
    }

    public List<CategoryPublicDto> listPublic() {
        return categoryRepository.findByIsActiveTrueOrderByDisplayOrderAsc().stream()
                .map(CategoryMapper::toPublicDto)
                .toList();
    }

    public CategoryPublicDto getPublic(UUID id) {
        return categoryRepository.findByIdAndIsActiveTrue(id)
                .map(CategoryMapper::toPublicDto)
                .orElseThrow(() -> new ResourceNotFoundException("Category not found: " + id));
    }

    public List<CategoryAdminDto> listAdmin() {
        return categoryRepository.findAllByOrderByDisplayOrderAsc().stream()
                .map(CategoryMapper::toAdminDto)
                .toList();
    }

    public CategoryAdminDto getAdmin(UUID id) {
        return CategoryMapper.toAdminDto(findOrThrow(id));
    }

    @Transactional
    public CategoryAdminDto create(CategoryUpsertRequest request) {
        int nextOrder = categoryRepository.findTopByOrderByDisplayOrderDesc()
                .map(c -> c.getDisplayOrder() + 1)
                .orElse(0);
        Category category = Category.builder()
                .nameAr(request.getNameAr())
                .nameEn(request.getNameEn())
                .descriptionAr(request.getDescriptionAr())
                .descriptionEn(request.getDescriptionEn())
                .isActive(true)
                .displayOrder(nextOrder)
                .build();
        return CategoryMapper.toAdminDto(categoryRepository.save(category));
    }

    @Transactional
    public CategoryAdminDto update(UUID id, CategoryUpsertRequest request) {
        Category category = findOrThrow(id);
        category.setNameAr(request.getNameAr());
        category.setNameEn(request.getNameEn());
        category.setDescriptionAr(request.getDescriptionAr());
        category.setDescriptionEn(request.getDescriptionEn());
        return CategoryMapper.toAdminDto(categoryRepository.save(category));
    }

    @Transactional
    public CategoryAdminDto setStatus(UUID id, boolean isActive) {
        Category category = findOrThrow(id);
        category.setActive(isActive);
        return CategoryMapper.toAdminDto(categoryRepository.save(category));
    }

    @Transactional
    public void reorder(List<ReorderItem> items) {
        for (ReorderItem item : items) {
            Category category = findOrThrow(item.getId());
            category.setDisplayOrder(item.getDisplayOrder());
            categoryRepository.save(category);
        }
    }

    @Transactional
    public void delete(UUID id) {
        Category category = findOrThrow(id);
        if (productRepository.existsByCategoryId(id)) {
            throw new ConflictException("Cannot delete a category that still has products assigned to it.");
        }
        categoryRepository.deleteById(category.getId());
    }

    private Category findOrThrow(UUID id) {
        return categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Category not found: " + id));
    }
}
```

- [ ] **Step 7: Run and confirm it passes**

Run: `mvn -q test -Dtest=CategoryServiceTest`
Expected: PASS.

- [ ] **Step 8: Commit**

```bash
git add backend/src/main/java/com/shamsprinting/category backend/src/test/java/com/shamsprinting/category/CategoryServiceTest.java
git commit -m "feat(backend): add Category DTOs, mapper, and service"
```

---

## Task 11: Category controllers

**Files:**
- Create: `backend/src/main/java/com/shamsprinting/category/CategoryController.java`
- Create: `backend/src/main/java/com/shamsprinting/category/AdminCategoryController.java`
- Test: `backend/src/test/java/com/shamsprinting/category/CategoryControllerTest.java`
- Test: `backend/src/test/java/com/shamsprinting/category/AdminCategoryControllerTest.java`

**Interfaces:**
- Consumes: `CategoryService` (Task 10).
- Produces: `GET /api/categories`, `GET /api/categories/{id}`, `GET/POST/PUT /api/admin/categories[/{id}]`, `PATCH /api/admin/categories/{id}/status`, `PATCH /api/admin/categories/reorder`, `DELETE /api/admin/categories/{id}`.

- [ ] **Step 1: Write the failing public controller test**

```java
package com.shamsprinting.category;

import com.shamsprinting.category.dto.CategoryPublicDto;
import com.shamsprinting.common.GlobalExceptionHandler;
import com.shamsprinting.common.ResourceNotFoundException;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;
import java.util.UUID;

import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(controllers = CategoryController.class)
@AutoConfigureMockMvc(addFilters = false)
@Import(GlobalExceptionHandler.class)
class CategoryControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private CategoryService categoryService;

    @Test
    void list_returnsPublicCategories() throws Exception {
        when(categoryService.listPublic()).thenReturn(List.of(
                new CategoryPublicDto(UUID.randomUUID(), "أ", "A", null, null, null)));

        mockMvc.perform(get("/api/categories"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].nameEn").value("A"));
    }

    @Test
    void getById_returns404WhenMissing() throws Exception {
        UUID id = UUID.randomUUID();
        when(categoryService.getPublic(id)).thenThrow(new ResourceNotFoundException("not found"));

        mockMvc.perform(get("/api/categories/" + id))
                .andExpect(status().isNotFound());
    }
}
```

- [ ] **Step 2: Run and confirm it fails**

Run: `mvn -q test -Dtest=CategoryControllerTest`
Expected: FAIL — `CategoryController` doesn't exist.

- [ ] **Step 3: Implement the public controller**

```java
package com.shamsprinting.category;

import com.shamsprinting.category.dto.CategoryPublicDto;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/categories")
public class CategoryController {

    private final CategoryService categoryService;

    public CategoryController(CategoryService categoryService) {
        this.categoryService = categoryService;
    }

    @GetMapping
    public List<CategoryPublicDto> list() {
        return categoryService.listPublic();
    }

    @GetMapping("/{id}")
    public CategoryPublicDto getById(@PathVariable UUID id) {
        return categoryService.getPublic(id);
    }
}
```

- [ ] **Step 4: Run and confirm the public controller test passes**

Run: `mvn -q test -Dtest=CategoryControllerTest`
Expected: PASS.

- [ ] **Step 5: Write the failing admin controller test**

```java
package com.shamsprinting.category;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.shamsprinting.category.dto.*;
import com.shamsprinting.common.ConflictException;
import com.shamsprinting.common.GlobalExceptionHandler;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(controllers = AdminCategoryController.class)
@AutoConfigureMockMvc(addFilters = false)
@Import(GlobalExceptionHandler.class)
class AdminCategoryControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private CategoryService categoryService;

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Test
    void create_withValidPayload_returns201() throws Exception {
        CategoryUpsertRequest request = new CategoryUpsertRequest();
        request.setNameAr("فئة");
        request.setNameEn("Category");
        CategoryAdminDto response = new CategoryAdminDto(
                UUID.randomUUID(), "فئة", "Category", null, null, null, true, 0, Instant.now(), Instant.now());
        when(categoryService.create(any())).thenReturn(response);

        mockMvc.perform(post("/api/admin/categories")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.nameEn").value("Category"));
    }

    @Test
    void create_withBlankName_returns400() throws Exception {
        CategoryUpsertRequest request = new CategoryUpsertRequest();
        request.setNameAr("فئة");
        request.setNameEn("");

        mockMvc.perform(post("/api/admin/categories")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void delete_whenCategoryHasProducts_returns409() throws Exception {
        UUID id = UUID.randomUUID();
        doThrow(new ConflictException("has products")).when(categoryService).delete(id);

        mockMvc.perform(delete("/api/admin/categories/" + id))
                .andExpect(status().isConflict());
    }

    @Test
    void reorder_withValidPayload_returns204() throws Exception {
        ReorderRequest request = new ReorderRequest();
        ReorderItem item = new ReorderItem();
        item.setId(UUID.randomUUID());
        item.setDisplayOrder(1);
        request.setItems(List.of(item));

        mockMvc.perform(patch("/api/admin/categories/reorder")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isNoContent());

        verify(categoryService).reorder(request.getItems());
    }
}
```

- [ ] **Step 6: Run and confirm it fails**

Run: `mvn -q test -Dtest=AdminCategoryControllerTest`
Expected: FAIL — `AdminCategoryController` doesn't exist.

- [ ] **Step 7: Implement the admin controller**

```java
package com.shamsprinting.category;

import com.shamsprinting.category.dto.*;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/admin/categories")
public class AdminCategoryController {

    private final CategoryService categoryService;

    public AdminCategoryController(CategoryService categoryService) {
        this.categoryService = categoryService;
    }

    @GetMapping
    public List<CategoryAdminDto> list() {
        return categoryService.listAdmin();
    }

    @GetMapping("/{id}")
    public CategoryAdminDto getById(@PathVariable UUID id) {
        return categoryService.getAdmin(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public CategoryAdminDto create(@Valid @RequestBody CategoryUpsertRequest request) {
        return categoryService.create(request);
    }

    @PutMapping("/{id}")
    public CategoryAdminDto update(@PathVariable UUID id, @Valid @RequestBody CategoryUpsertRequest request) {
        return categoryService.update(id, request);
    }

    @PatchMapping("/{id}/status")
    public CategoryAdminDto setStatus(@PathVariable UUID id, @Valid @RequestBody StatusUpdateRequest request) {
        return categoryService.setStatus(id, request.getIsActive());
    }

    @PatchMapping("/reorder")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void reorder(@Valid @RequestBody ReorderRequest request) {
        categoryService.reorder(request.getItems());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable UUID id) {
        categoryService.delete(id);
    }
}
```

- [ ] **Step 8: Run and confirm it passes**

Run: `mvn -q test -Dtest=AdminCategoryControllerTest`
Expected: PASS.

- [ ] **Step 9: Commit**

```bash
git add backend/src/main/java/com/shamsprinting/category/CategoryController.java backend/src/main/java/com/shamsprinting/category/AdminCategoryController.java backend/src/test/java/com/shamsprinting/category/CategoryControllerTest.java backend/src/test/java/com/shamsprinting/category/AdminCategoryControllerTest.java
git commit -m "feat(backend): add public and admin Category controllers"
```

---

## Task 12: Product DTOs, mapper, and service

**Files:**
- Create: `backend/src/main/java/com/shamsprinting/product/dto/CategorySummaryDto.java`
- Create: `backend/src/main/java/com/shamsprinting/product/dto/ProductPublicSummaryDto.java`
- Create: `backend/src/main/java/com/shamsprinting/product/dto/ProductPublicDetailDto.java`
- Create: `backend/src/main/java/com/shamsprinting/product/dto/ProductAdminDto.java`
- Create: `backend/src/main/java/com/shamsprinting/product/dto/ProductUpsertRequest.java`
- Create: `backend/src/main/java/com/shamsprinting/product/dto/StatusUpdateRequest.java`
- Create: `backend/src/main/java/com/shamsprinting/product/dto/FeaturedUpdateRequest.java`
- Create: `backend/src/main/java/com/shamsprinting/product/dto/ReorderItem.java`
- Create: `backend/src/main/java/com/shamsprinting/product/dto/ReorderRequest.java`
- Create: `backend/src/main/java/com/shamsprinting/product/ProductMapper.java`
- Create: `backend/src/main/java/com/shamsprinting/product/ProductService.java`
- Modify: `backend/src/main/java/com/shamsprinting/product/ProductRepository.java` (add `findAllByOrderByDisplayOrderAsc`, `findTopByOrderByDisplayOrderDesc`)
- Test: `backend/src/test/java/com/shamsprinting/product/ProductServiceTest.java`

**Interfaces:**
- Consumes: `ProductRepository` (Task 9), `CategoryRepository` (Task 8), `ResourceNotFoundException` (Task 2). Image fields (`mainImageUrl`, `imageUrls`) are intentionally always empty/null in Phase 1 — Phase 2 wires them up without reshaping these DTOs.
- Produces: `ProductService`, consumed by Task 13's controllers and Task 16's dashboard summary.

- [ ] **Step 1: Write the failing service test**

```java
package com.shamsprinting.product;

import com.shamsprinting.category.Category;
import com.shamsprinting.category.CategoryRepository;
import com.shamsprinting.common.ResourceNotFoundException;
import com.shamsprinting.product.dto.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ProductServiceTest {

    @Mock
    private ProductRepository productRepository;

    @Mock
    private CategoryRepository categoryRepository;

    private ProductService service;

    @BeforeEach
    void setUp() {
        service = new ProductService(productRepository, categoryRepository);
    }

    @Test
    void create_withUnknownCategoryId_throwsIllegalArgument() {
        UUID categoryId = UUID.randomUUID();
        when(categoryRepository.findById(categoryId)).thenReturn(Optional.empty());

        ProductUpsertRequest request = new ProductUpsertRequest();
        request.setCategoryId(categoryId);
        request.setNameAr("منتج");
        request.setNameEn("Product");

        assertThatThrownBy(() -> service.create(request)).isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void create_withValidCategory_savesActiveNonFeaturedProduct() {
        UUID categoryId = UUID.randomUUID();
        Category category = Category.builder().id(categoryId).nameEn("Cat").build();
        when(categoryRepository.findById(categoryId)).thenReturn(Optional.of(category));
        when(productRepository.findTopByOrderByDisplayOrderDesc()).thenReturn(Optional.empty());
        when(productRepository.save(any(Product.class))).thenAnswer(inv -> inv.getArgument(0));

        ProductUpsertRequest request = new ProductUpsertRequest();
        request.setCategoryId(categoryId);
        request.setNameAr("منتج");
        request.setNameEn("Product");

        ProductAdminDto result = service.create(request);

        assertThat(result.isActive()).isTrue();
        assertThat(result.isFeatured()).isFalse();
        assertThat(result.categoryId()).isEqualTo(categoryId);
    }

    @Test
    void listByCategoryPublic_throwsWhenCategoryMissingOrInactive() {
        UUID categoryId = UUID.randomUUID();
        when(categoryRepository.findByIdAndIsActiveTrue(categoryId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.listByCategoryPublic(categoryId))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void listFeaturedPublic_delegatesToRepository() {
        when(productRepository.findByIsActiveTrueAndIsFeaturedTrueOrderByDisplayOrderAsc())
                .thenReturn(List.of());

        List<ProductPublicSummaryDto> result = service.listFeaturedPublic();

        assertThat(result).isEmpty();
        verify(productRepository).findByIsActiveTrueAndIsFeaturedTrueOrderByDisplayOrderAsc();
    }
}
```

- [ ] **Step 2: Run and confirm it fails**

Run: `mvn -q test -Dtest=ProductServiceTest`
Expected: FAIL — DTOs, `ProductMapper`, `ProductService` don't exist.

- [ ] **Step 3: Implement the DTOs**

```java
package com.shamsprinting.product.dto;

import java.util.UUID;

public record CategorySummaryDto(UUID id, String nameAr, String nameEn) {
}
```

```java
package com.shamsprinting.product.dto;

import java.util.UUID;

public record ProductPublicSummaryDto(
        UUID id,
        String nameAr,
        String nameEn,
        String descriptionAr,
        String descriptionEn,
        String mainImageUrl
) {
}
```

```java
package com.shamsprinting.product.dto;

import java.util.List;
import java.util.UUID;

public record ProductPublicDetailDto(
        UUID id,
        String nameAr,
        String nameEn,
        String descriptionAr,
        String descriptionEn,
        CategorySummaryDto category,
        List<String> imageUrls
) {
}
```

```java
package com.shamsprinting.product.dto;

import java.time.Instant;
import java.util.UUID;

public record ProductAdminDto(
        UUID id,
        UUID categoryId,
        String categoryNameEn,
        String nameAr,
        String nameEn,
        String descriptionAr,
        String descriptionEn,
        boolean isFeatured,
        boolean isActive,
        int displayOrder,
        Instant createdAt,
        Instant updatedAt
) {
}
```

```java
package com.shamsprinting.product.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

import java.util.UUID;

@Getter
@Setter
public class ProductUpsertRequest {
    @NotNull
    private UUID categoryId;

    @NotBlank
    private String nameAr;

    @NotBlank
    private String nameEn;

    private String descriptionAr;

    private String descriptionEn;
}
```

```java
package com.shamsprinting.product.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class StatusUpdateRequest {
    @NotNull
    private Boolean isActive;
}
```

```java
package com.shamsprinting.product.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class FeaturedUpdateRequest {
    @NotNull
    private Boolean isFeatured;
}
```

```java
package com.shamsprinting.product.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

import java.util.UUID;

@Getter
@Setter
public class ReorderItem {
    @NotNull
    private UUID id;

    @Min(0)
    private int displayOrder;
}
```

```java
package com.shamsprinting.product.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import lombok.Getter;
import lombok.Setter;

import java.util.List;

@Getter
@Setter
public class ReorderRequest {
    @NotEmpty
    private List<@Valid ReorderItem> items;
}
```

- [ ] **Step 4: Implement the mapper**

```java
package com.shamsprinting.product;

import com.shamsprinting.product.dto.*;

import java.util.List;

public final class ProductMapper {

    private ProductMapper() {
    }

    public static ProductPublicSummaryDto toPublicSummary(Product product) {
        return new ProductPublicSummaryDto(
                product.getId(),
                product.getNameAr(),
                product.getNameEn(),
                product.getDescriptionAr(),
                product.getDescriptionEn(),
                null);
    }

    public static ProductPublicDetailDto toPublicDetail(Product product) {
        CategorySummaryDto category = new CategorySummaryDto(
                product.getCategory().getId(),
                product.getCategory().getNameAr(),
                product.getCategory().getNameEn());
        return new ProductPublicDetailDto(
                product.getId(),
                product.getNameAr(),
                product.getNameEn(),
                product.getDescriptionAr(),
                product.getDescriptionEn(),
                category,
                List.of());
    }

    public static ProductAdminDto toAdminDto(Product product) {
        return new ProductAdminDto(
                product.getId(),
                product.getCategory().getId(),
                product.getCategory().getNameEn(),
                product.getNameAr(),
                product.getNameEn(),
                product.getDescriptionAr(),
                product.getDescriptionEn(),
                product.isFeatured(),
                product.isActive(),
                product.getDisplayOrder(),
                product.getCreatedAt(),
                product.getUpdatedAt());
    }
}
```

- [ ] **Step 5: Add repository methods**

Add to `ProductRepository` (from Task 9):

```java
    List<Product> findAllByOrderByDisplayOrderAsc();

    java.util.Optional<Product> findTopByOrderByDisplayOrderDesc();
```

- [ ] **Step 6: Implement the service**

```java
package com.shamsprinting.product;

import com.shamsprinting.category.Category;
import com.shamsprinting.category.CategoryRepository;
import com.shamsprinting.common.ResourceNotFoundException;
import com.shamsprinting.product.dto.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
public class ProductService {

    private final ProductRepository productRepository;
    private final CategoryRepository categoryRepository;

    public ProductService(ProductRepository productRepository, CategoryRepository categoryRepository) {
        this.productRepository = productRepository;
        this.categoryRepository = categoryRepository;
    }

    public List<ProductPublicSummaryDto> listFeaturedPublic() {
        return productRepository.findByIsActiveTrueAndIsFeaturedTrueOrderByDisplayOrderAsc().stream()
                .map(ProductMapper::toPublicSummary)
                .toList();
    }

    public List<ProductPublicSummaryDto> listByCategoryPublic(UUID categoryId) {
        categoryRepository.findByIdAndIsActiveTrue(categoryId)
                .orElseThrow(() -> new ResourceNotFoundException("Category not found: " + categoryId));
        return productRepository.findByCategoryIdAndIsActiveTrueOrderByDisplayOrderAsc(categoryId).stream()
                .map(ProductMapper::toPublicSummary)
                .toList();
    }

    public ProductPublicDetailDto getPublic(UUID id) {
        return productRepository.findByIdAndIsActiveTrue(id)
                .map(ProductMapper::toPublicDetail)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found: " + id));
    }

    public List<ProductAdminDto> listAdmin() {
        return productRepository.findAllByOrderByDisplayOrderAsc().stream()
                .map(ProductMapper::toAdminDto)
                .toList();
    }

    public ProductAdminDto getAdmin(UUID id) {
        return ProductMapper.toAdminDto(findOrThrow(id));
    }

    @Transactional
    public ProductAdminDto create(ProductUpsertRequest request) {
        Category category = requireCategory(request.getCategoryId());
        int nextOrder = productRepository.findTopByOrderByDisplayOrderDesc()
                .map(p -> p.getDisplayOrder() + 1)
                .orElse(0);
        Product product = Product.builder()
                .category(category)
                .nameAr(request.getNameAr())
                .nameEn(request.getNameEn())
                .descriptionAr(request.getDescriptionAr())
                .descriptionEn(request.getDescriptionEn())
                .isActive(true)
                .isFeatured(false)
                .displayOrder(nextOrder)
                .build();
        return ProductMapper.toAdminDto(productRepository.save(product));
    }

    @Transactional
    public ProductAdminDto update(UUID id, ProductUpsertRequest request) {
        Product product = findOrThrow(id);
        product.setCategory(requireCategory(request.getCategoryId()));
        product.setNameAr(request.getNameAr());
        product.setNameEn(request.getNameEn());
        product.setDescriptionAr(request.getDescriptionAr());
        product.setDescriptionEn(request.getDescriptionEn());
        return ProductMapper.toAdminDto(productRepository.save(product));
    }

    @Transactional
    public ProductAdminDto setStatus(UUID id, boolean isActive) {
        Product product = findOrThrow(id);
        product.setActive(isActive);
        return ProductMapper.toAdminDto(productRepository.save(product));
    }

    @Transactional
    public ProductAdminDto setFeatured(UUID id, boolean isFeatured) {
        Product product = findOrThrow(id);
        product.setFeatured(isFeatured);
        return ProductMapper.toAdminDto(productRepository.save(product));
    }

    @Transactional
    public void reorder(List<ReorderItem> items) {
        for (ReorderItem item : items) {
            Product product = findOrThrow(item.getId());
            product.setDisplayOrder(item.getDisplayOrder());
            productRepository.save(product);
        }
    }

    @Transactional
    public void delete(UUID id) {
        Product product = findOrThrow(id);
        productRepository.deleteById(product.getId());
    }

    private Category requireCategory(UUID categoryId) {
        return categoryRepository.findById(categoryId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "categoryId does not reference an existing category: " + categoryId));
    }

    private Product findOrThrow(UUID id) {
        return productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product not found: " + id));
    }
}
```

- [ ] **Step 7: Run and confirm it passes**

Run: `mvn -q test -Dtest=ProductServiceTest`
Expected: PASS.

- [ ] **Step 8: Commit**

```bash
git add backend/src/main/java/com/shamsprinting/product backend/src/test/java/com/shamsprinting/product/ProductServiceTest.java
git commit -m "feat(backend): add Product DTOs, mapper, and service"
```

---

## Task 13: Product controllers

**Files:**
- Create: `backend/src/main/java/com/shamsprinting/product/ProductController.java`
- Create: `backend/src/main/java/com/shamsprinting/product/AdminProductController.java`
- Test: `backend/src/test/java/com/shamsprinting/product/ProductControllerTest.java`
- Test: `backend/src/test/java/com/shamsprinting/product/AdminProductControllerTest.java`

**Interfaces:**
- Consumes: `ProductService` (Task 12).
- Produces: `GET /api/products/featured`, `GET /api/categories/{categoryId}/products`, `GET /api/products/{id}`, and the full `/api/admin/products/**` CRUD + status/featured/reorder set.

- [ ] **Step 1: Write the failing public controller test**

```java
package com.shamsprinting.product;

import com.shamsprinting.common.GlobalExceptionHandler;
import com.shamsprinting.product.dto.ProductPublicSummaryDto;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;
import java.util.UUID;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(controllers = ProductController.class)
@AutoConfigureMockMvc(addFilters = false)
@Import(GlobalExceptionHandler.class)
class ProductControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private ProductService productService;

    @Test
    void featured_returnsList() throws Exception {
        when(productService.listFeaturedPublic()).thenReturn(List.of(
                new ProductPublicSummaryDto(UUID.randomUUID(), "أ", "A", null, null, null)));

        mockMvc.perform(get("/api/products/featured"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].nameEn").value("A"));
    }

    @Test
    void byCategory_returnsList() throws Exception {
        UUID categoryId = UUID.randomUUID();
        when(productService.listByCategoryPublic(categoryId)).thenReturn(List.of());

        mockMvc.perform(get("/api/categories/" + categoryId + "/products"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray());
    }
}
```

- [ ] **Step 2: Run and confirm it fails**

Run: `mvn -q test -Dtest=ProductControllerTest`
Expected: FAIL — `ProductController` doesn't exist.

- [ ] **Step 3: Implement the public controller**

```java
package com.shamsprinting.product;

import com.shamsprinting.product.dto.ProductPublicDetailDto;
import com.shamsprinting.product.dto.ProductPublicSummaryDto;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
public class ProductController {

    private final ProductService productService;

    public ProductController(ProductService productService) {
        this.productService = productService;
    }

    @GetMapping("/api/products/featured")
    public List<ProductPublicSummaryDto> featured() {
        return productService.listFeaturedPublic();
    }

    @GetMapping("/api/categories/{categoryId}/products")
    public List<ProductPublicSummaryDto> byCategory(@PathVariable UUID categoryId) {
        return productService.listByCategoryPublic(categoryId);
    }

    @GetMapping("/api/products/{id}")
    public ProductPublicDetailDto getById(@PathVariable UUID id) {
        return productService.getPublic(id);
    }
}
```

- [ ] **Step 4: Run and confirm the public controller test passes**

Run: `mvn -q test -Dtest=ProductControllerTest`
Expected: PASS.

- [ ] **Step 5: Write the failing admin controller test**

```java
package com.shamsprinting.product;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.shamsprinting.common.GlobalExceptionHandler;
import com.shamsprinting.product.dto.*;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Instant;
import java.util.UUID;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(controllers = AdminProductController.class)
@AutoConfigureMockMvc(addFilters = false)
@Import(GlobalExceptionHandler.class)
class AdminProductControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private ProductService productService;

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Test
    void create_withUnknownCategory_returns400() throws Exception {
        ProductUpsertRequest request = new ProductUpsertRequest();
        request.setCategoryId(UUID.randomUUID());
        request.setNameAr("منتج");
        request.setNameEn("Product");
        when(productService.create(any())).thenThrow(new IllegalArgumentException("bad categoryId"));

        mockMvc.perform(post("/api/admin/products")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void setFeatured_returnsUpdatedProduct() throws Exception {
        UUID id = UUID.randomUUID();
        ProductAdminDto response = new ProductAdminDto(
                id, UUID.randomUUID(), "Cat", "منتج", "Product", null, null, true, true, 0, Instant.now(), Instant.now());
        when(productService.setFeatured(eq(id), eq(true))).thenReturn(response);

        FeaturedUpdateRequest request = new FeaturedUpdateRequest();
        request.setIsFeatured(true);

        mockMvc.perform(patch("/api/admin/products/" + id + "/featured")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.isFeatured").value(true));
    }
}
```

- [ ] **Step 6: Run and confirm it fails**

Run: `mvn -q test -Dtest=AdminProductControllerTest`
Expected: FAIL — `AdminProductController` doesn't exist.

- [ ] **Step 7: Implement the admin controller**

```java
package com.shamsprinting.product;

import com.shamsprinting.product.dto.*;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/admin/products")
public class AdminProductController {

    private final ProductService productService;

    public AdminProductController(ProductService productService) {
        this.productService = productService;
    }

    @GetMapping
    public List<ProductAdminDto> list() {
        return productService.listAdmin();
    }

    @GetMapping("/{id}")
    public ProductAdminDto getById(@PathVariable UUID id) {
        return productService.getAdmin(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ProductAdminDto create(@Valid @RequestBody ProductUpsertRequest request) {
        return productService.create(request);
    }

    @PutMapping("/{id}")
    public ProductAdminDto update(@PathVariable UUID id, @Valid @RequestBody ProductUpsertRequest request) {
        return productService.update(id, request);
    }

    @PatchMapping("/{id}/status")
    public ProductAdminDto setStatus(@PathVariable UUID id, @Valid @RequestBody StatusUpdateRequest request) {
        return productService.setStatus(id, request.getIsActive());
    }

    @PatchMapping("/{id}/featured")
    public ProductAdminDto setFeatured(@PathVariable UUID id, @Valid @RequestBody FeaturedUpdateRequest request) {
        return productService.setFeatured(id, request.getIsFeatured());
    }

    @PatchMapping("/reorder")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void reorder(@Valid @RequestBody ReorderRequest request) {
        productService.reorder(request.getItems());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable UUID id) {
        productService.delete(id);
    }
}
```

- [ ] **Step 8: Run and confirm it passes**

Run: `mvn -q test -Dtest=AdminProductControllerTest`
Expected: PASS.

- [ ] **Step 9: Commit**

```bash
git add backend/src/main/java/com/shamsprinting/product/ProductController.java backend/src/main/java/com/shamsprinting/product/AdminProductController.java backend/src/test/java/com/shamsprinting/product/ProductControllerTest.java backend/src/test/java/com/shamsprinting/product/AdminProductControllerTest.java
git commit -m "feat(backend): add public and admin Product controllers"
```

---

## Task 14: Website Settings and Why Choose Us entities, migration, and repositories

**Files:**
- Create: `backend/src/main/resources/db/migration/V4__create_website_settings_tables.sql`
- Create: `backend/src/main/java/com/shamsprinting/settings/IconKey.java`
- Create: `backend/src/main/java/com/shamsprinting/settings/WebsiteSettings.java`
- Create: `backend/src/main/java/com/shamsprinting/settings/WhyChooseUsItem.java`
- Create: `backend/src/main/java/com/shamsprinting/settings/WebsiteSettingsRepository.java`
- Create: `backend/src/main/java/com/shamsprinting/settings/WhyChooseUsItemRepository.java`
- Test: `backend/src/test/java/com/shamsprinting/settings/WhyChooseUsItemRepositoryTest.java`

**Interfaces:**
- Produces: `WebsiteSettings` (single row, id=1), `WhyChooseUsItem{id, settingId, iconKey: IconKey, titleAr, titleEn, descriptionAr, descriptionEn, displayOrder}`; `WhyChooseUsItemRepository.findAllByOrderByDisplayOrderAsc()`. Consumed by Task 15's `SiteSettingsService`.

- [ ] **Step 1: Write the migration (with seed data)**

```sql
CREATE TABLE website_settings (
    id SMALLINT PRIMARY KEY DEFAULT 1,
    hero_headline_ar VARCHAR(300),
    hero_headline_en VARCHAR(300),
    hero_subtitle_ar VARCHAR(500),
    hero_subtitle_en VARCHAR(500),
    hero_cta_ar VARCHAR(100),
    hero_cta_en VARCHAR(100),
    hero_image_url VARCHAR(500),
    hero_image_public_id VARCHAR(255),
    about_text_ar TEXT,
    about_text_en TEXT,
    about_image_url VARCHAR(500),
    about_image_public_id VARCHAR(255),
    why_title_ar VARCHAR(300),
    why_title_en VARCHAR(300),
    footer_text_ar VARCHAR(500),
    footer_text_en VARCHAR(500),
    phone VARCHAR(50),
    whatsapp_number VARCHAR(50),
    instagram_url VARCHAR(300),
    facebook_url VARCHAR(300),
    address_ar VARCHAR(500),
    address_en VARCHAR(500),
    google_maps_url VARCHAR(500),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_website_settings_single_row CHECK (id = 1)
);

CREATE TABLE why_choose_us_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    setting_id SMALLINT NOT NULL REFERENCES website_settings (id),
    icon_key VARCHAR(50) NOT NULL,
    title_ar VARCHAR(200) NOT NULL,
    title_en VARCHAR(200) NOT NULL,
    description_ar TEXT,
    description_en TEXT,
    display_order INTEGER NOT NULL DEFAULT 0
);

INSERT INTO website_settings (id) VALUES (1);

INSERT INTO why_choose_us_items (setting_id, icon_key, title_ar, title_en, description_ar, description_en, display_order) VALUES
 (1, 'QUALITY', 'جودة الطباعة', 'Printing Quality', 'وصف قابل للتعديل من لوحة التحكم.', 'Editable description from the admin dashboard.', 1),
 (1, 'VARIETY', 'تنوع المنتجات والخدمات', 'Variety of Products & Services', 'وصف قابل للتعديل من لوحة التحكم.', 'Editable description from the admin dashboard.', 2),
 (1, 'DETAIL', 'دقة في التفاصيل', 'Attention to Detail', 'وصف قابل للتعديل من لوحة التحكم.', 'Editable description from the admin dashboard.', 3),
 (1, 'SPEED', 'سرعة التنفيذ', 'Speed of Execution', 'وصف قابل للتعديل من لوحة التحكم.', 'Editable description from the admin dashboard.', 4);
```

- [ ] **Step 2: Write the failing repository test**

```java
package com.shamsprinting.settings;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.jdbc.AutoConfigureTestDatabase;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.test.context.TestPropertySource;

import static org.assertj.core.api.Assertions.assertThat;

@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.ANY)
@TestPropertySource(properties = {
        "spring.flyway.enabled=false",
        "spring.jpa.hibernate.ddl-auto=create-drop"
})
class WhyChooseUsItemRepositoryTest {

    @Autowired
    private jakarta.persistence.EntityManager entityManager;

    @Autowired
    private WhyChooseUsItemRepository whyChooseUsItemRepository;

    @Test
    void findAllByOrderByDisplayOrderAsc_returnsItemsInOrder() {
        WebsiteSettings settings = WebsiteSettings.builder().id((short) 1).build();
        entityManager.persist(settings);

        whyChooseUsItemRepository.save(item(2, "SPEED", "Speed"));
        whyChooseUsItemRepository.save(item(1, "QUALITY", "Quality"));

        var result = whyChooseUsItemRepository.findAllByOrderByDisplayOrderAsc();

        assertThat(result).extracting(WhyChooseUsItem::getTitleEn).containsExactly("Quality", "Speed");
    }

    private WhyChooseUsItem item(int order, String iconKey, String titleEn) {
        return WhyChooseUsItem.builder()
                .settingId((short) 1)
                .iconKey(IconKey.valueOf(iconKey))
                .titleAr("عنوان")
                .titleEn(titleEn)
                .displayOrder(order)
                .build();
    }
}
```

- [ ] **Step 3: Run and confirm it fails**

Run: `mvn -q test -Dtest=WhyChooseUsItemRepositoryTest`
Expected: FAIL — `WebsiteSettings`, `WhyChooseUsItem`, `IconKey`, repositories don't exist.

- [ ] **Step 4: Implement `IconKey`**

```java
package com.shamsprinting.settings;

public enum IconKey {
    QUALITY, VARIETY, DETAIL, SPEED
}
```

- [ ] **Step 5: Implement the entities**

```java
package com.shamsprinting.settings;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

@Entity
@Table(name = "website_settings")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class WebsiteSettings {

    @Id
    private Short id;

    @Column(name = "hero_headline_ar", length = 300)
    private String heroHeadlineAr;
    @Column(name = "hero_headline_en", length = 300)
    private String heroHeadlineEn;
    @Column(name = "hero_subtitle_ar", length = 500)
    private String heroSubtitleAr;
    @Column(name = "hero_subtitle_en", length = 500)
    private String heroSubtitleEn;
    @Column(name = "hero_cta_ar", length = 100)
    private String heroCtaAr;
    @Column(name = "hero_cta_en", length = 100)
    private String heroCtaEn;
    @Column(name = "hero_image_url", length = 500)
    private String heroImageUrl;
    @Column(name = "hero_image_public_id", length = 255)
    private String heroImagePublicId;

    @Column(name = "about_text_ar", columnDefinition = "TEXT")
    private String aboutTextAr;
    @Column(name = "about_text_en", columnDefinition = "TEXT")
    private String aboutTextEn;
    @Column(name = "about_image_url", length = 500)
    private String aboutImageUrl;
    @Column(name = "about_image_public_id", length = 255)
    private String aboutImagePublicId;

    @Column(name = "why_title_ar", length = 300)
    private String whyTitleAr;
    @Column(name = "why_title_en", length = 300)
    private String whyTitleEn;

    @Column(name = "footer_text_ar", length = 500)
    private String footerTextAr;
    @Column(name = "footer_text_en", length = 500)
    private String footerTextEn;

    @Column(length = 50)
    private String phone;
    @Column(name = "whatsapp_number", length = 50)
    private String whatsappNumber;
    @Column(name = "instagram_url", length = 300)
    private String instagramUrl;
    @Column(name = "facebook_url", length = 300)
    private String facebookUrl;
    @Column(name = "address_ar", length = 500)
    private String addressAr;
    @Column(name = "address_en", length = 500)
    private String addressEn;
    @Column(name = "google_maps_url", length = 500)
    private String googleMapsUrl;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    @PreUpdate
    void onSave() {
        updatedAt = Instant.now();
    }
}
```

```java
package com.shamsprinting.settings;

import jakarta.persistence.*;
import lombok.*;

import java.util.UUID;

@Entity
@Table(name = "why_choose_us_items")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class WhyChooseUsItem {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "setting_id", nullable = false)
    private short settingId;

    @Enumerated(EnumType.STRING)
    @Column(name = "icon_key", nullable = false, length = 50)
    private IconKey iconKey;

    @Column(name = "title_ar", nullable = false, length = 200)
    private String titleAr;

    @Column(name = "title_en", nullable = false, length = 200)
    private String titleEn;

    @Column(name = "description_ar", columnDefinition = "TEXT")
    private String descriptionAr;

    @Column(name = "description_en", columnDefinition = "TEXT")
    private String descriptionEn;

    @Column(name = "display_order", nullable = false)
    private int displayOrder;
}
```

- [ ] **Step 6: Implement the repositories**

```java
package com.shamsprinting.settings;

import org.springframework.data.jpa.repository.JpaRepository;

public interface WebsiteSettingsRepository extends JpaRepository<WebsiteSettings, Short> {
}
```

```java
package com.shamsprinting.settings;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface WhyChooseUsItemRepository extends JpaRepository<WhyChooseUsItem, UUID> {
    List<WhyChooseUsItem> findAllByOrderByDisplayOrderAsc();
}
```

- [ ] **Step 7: Run and confirm it passes, then run the smoke test**

Run: `mvn -q test -Dtest=WhyChooseUsItemRepositoryTest`
Expected: PASS.

Run: `mvn -q test -Dtest=ShamsPrintingApplicationSmokeTest`
Expected: PASS — Flyway applies `V4__create_website_settings_tables.sql` including its seed data.

- [ ] **Step 8: Commit**

```bash
git add backend/src/main/resources/db/migration/V4__create_website_settings_tables.sql backend/src/main/java/com/shamsprinting/settings/IconKey.java backend/src/main/java/com/shamsprinting/settings/WebsiteSettings.java backend/src/main/java/com/shamsprinting/settings/WhyChooseUsItem.java backend/src/main/java/com/shamsprinting/settings/WebsiteSettingsRepository.java backend/src/main/java/com/shamsprinting/settings/WhyChooseUsItemRepository.java backend/src/test/java/com/shamsprinting/settings/WhyChooseUsItemRepositoryTest.java
git commit -m "feat(backend): add Website Settings and Why Choose Us entities with seeded data"
```

---

## Task 15: Website Settings DTOs, mapper, service, and controllers

**Files:**
- Create: `backend/src/main/java/com/shamsprinting/settings/dto/WhyChooseUsItemDto.java`
- Create: `backend/src/main/java/com/shamsprinting/settings/dto/SiteSettingsPublicDto.java`
- Create: `backend/src/main/java/com/shamsprinting/settings/dto/SiteSettingsAdminDto.java`
- Create: `backend/src/main/java/com/shamsprinting/settings/dto/WhyChooseUsItemUpdate.java`
- Create: `backend/src/main/java/com/shamsprinting/settings/dto/SiteSettingsUpdateRequest.java`
- Create: `backend/src/main/java/com/shamsprinting/settings/SiteSettingsMapper.java`
- Create: `backend/src/main/java/com/shamsprinting/settings/SiteSettingsService.java`
- Create: `backend/src/main/java/com/shamsprinting/settings/SiteSettingsController.java`
- Create: `backend/src/main/java/com/shamsprinting/settings/AdminSiteSettingsController.java`
- Test: `backend/src/test/java/com/shamsprinting/settings/SiteSettingsServiceTest.java`
- Test: `backend/src/test/java/com/shamsprinting/settings/AdminSiteSettingsControllerTest.java`

**Interfaces:**
- Consumes: `WebsiteSettingsRepository`, `WhyChooseUsItemRepository` (Task 14).
- Produces: `GET /api/site-settings`, `GET /api/admin/site-settings`, `PUT /api/admin/site-settings`. Hero/About image upload sub-endpoints are deferred to Phase 2 (Cloudinary).

- [ ] **Step 1: Write the failing service test**

```java
package com.shamsprinting.settings;

import com.shamsprinting.settings.dto.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class SiteSettingsServiceTest {

    @Mock
    private WebsiteSettingsRepository websiteSettingsRepository;

    @Mock
    private WhyChooseUsItemRepository whyChooseUsItemRepository;

    private SiteSettingsService service;

    @BeforeEach
    void setUp() {
        service = new SiteSettingsService(websiteSettingsRepository, whyChooseUsItemRepository);
    }

    @Test
    void update_appliesContactFieldsAndSavesWhyChooseUsItems() {
        WebsiteSettings settings = WebsiteSettings.builder().id((short) 1).build();
        when(websiteSettingsRepository.findById((short) 1)).thenReturn(Optional.of(settings));
        when(websiteSettingsRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        UUID itemId = UUID.randomUUID();
        WhyChooseUsItem existingItem = WhyChooseUsItem.builder()
                .id(itemId).settingId((short) 1).iconKey(IconKey.QUALITY)
                .titleAr("أ").titleEn("A").displayOrder(0).build();
        when(whyChooseUsItemRepository.findById(itemId)).thenReturn(Optional.of(existingItem));
        when(whyChooseUsItemRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(whyChooseUsItemRepository.findAllByOrderByDisplayOrderAsc()).thenReturn(List.of(existingItem));

        SiteSettingsUpdateRequest request = new SiteSettingsUpdateRequest();
        request.setPhone("+962790000000");
        WhyChooseUsItemUpdate itemUpdate = new WhyChooseUsItemUpdate();
        itemUpdate.setId(itemId);
        itemUpdate.setIconKey(IconKey.SPEED);
        itemUpdate.setTitleAr("سرعة");
        itemUpdate.setTitleEn("Speed");
        itemUpdate.setDisplayOrder(1);
        request.setWhyChooseUsItems(List.of(itemUpdate));

        SiteSettingsAdminDto result = service.update(request);

        assertThat(result.phone()).isEqualTo("+962790000000");
        assertThat(existingItem.getIconKey()).isEqualTo(IconKey.SPEED);
        assertThat(existingItem.getTitleEn()).isEqualTo("Speed");
    }

    @Test
    void update_withUnknownWhyChooseUsItemId_throwsIllegalArgument() {
        WebsiteSettings settings = WebsiteSettings.builder().id((short) 1).build();
        when(websiteSettingsRepository.findById((short) 1)).thenReturn(Optional.of(settings));

        UUID unknownId = UUID.randomUUID();
        when(whyChooseUsItemRepository.findById(unknownId)).thenReturn(Optional.empty());

        SiteSettingsUpdateRequest request = new SiteSettingsUpdateRequest();
        WhyChooseUsItemUpdate itemUpdate = new WhyChooseUsItemUpdate();
        itemUpdate.setId(unknownId);
        itemUpdate.setIconKey(IconKey.SPEED);
        itemUpdate.setTitleAr("سرعة");
        itemUpdate.setTitleEn("Speed");
        itemUpdate.setDisplayOrder(1);
        request.setWhyChooseUsItems(List.of(itemUpdate));

        assertThatThrownBy(() -> service.update(request)).isInstanceOf(IllegalArgumentException.class);
    }
}
```

- [ ] **Step 2: Run and confirm it fails**

Run: `mvn -q test -Dtest=SiteSettingsServiceTest`
Expected: FAIL — DTOs and `SiteSettingsService` don't exist.

- [ ] **Step 3: Implement the DTOs**

```java
package com.shamsprinting.settings.dto;

import com.shamsprinting.settings.IconKey;

import java.util.UUID;

public record WhyChooseUsItemDto(
        UUID id, IconKey iconKey, String titleAr, String titleEn,
        String descriptionAr, String descriptionEn, int displayOrder) {
}
```

```java
package com.shamsprinting.settings.dto;

import java.util.List;

public record SiteSettingsPublicDto(
        String heroHeadlineAr, String heroHeadlineEn,
        String heroSubtitleAr, String heroSubtitleEn,
        String heroCtaAr, String heroCtaEn,
        String heroImageUrl,
        String aboutTextAr, String aboutTextEn, String aboutImageUrl,
        String whyTitleAr, String whyTitleEn,
        List<WhyChooseUsItemDto> whyChooseUsItems,
        String footerTextAr, String footerTextEn,
        String phone, String whatsappNumber, String instagramUrl, String facebookUrl,
        String addressAr, String addressEn, String googleMapsUrl) {
}
```

```java
package com.shamsprinting.settings.dto;

import java.time.Instant;
import java.util.List;

public record SiteSettingsAdminDto(
        String heroHeadlineAr, String heroHeadlineEn,
        String heroSubtitleAr, String heroSubtitleEn,
        String heroCtaAr, String heroCtaEn,
        String heroImageUrl,
        String aboutTextAr, String aboutTextEn, String aboutImageUrl,
        String whyTitleAr, String whyTitleEn,
        List<WhyChooseUsItemDto> whyChooseUsItems,
        String footerTextAr, String footerTextEn,
        String phone, String whatsappNumber, String instagramUrl, String facebookUrl,
        String addressAr, String addressEn, String googleMapsUrl,
        Instant updatedAt) {
}
```

```java
package com.shamsprinting.settings.dto;

import com.shamsprinting.settings.IconKey;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

import java.util.UUID;

@Getter
@Setter
public class WhyChooseUsItemUpdate {
    @NotNull
    private UUID id;

    @NotNull
    private IconKey iconKey;

    @NotBlank
    private String titleAr;

    @NotBlank
    private String titleEn;

    private String descriptionAr;

    private String descriptionEn;

    @Min(0)
    private int displayOrder;
}
```

```java
package com.shamsprinting.settings.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

import java.util.List;

@Getter
@Setter
public class SiteSettingsUpdateRequest {
    private String heroHeadlineAr;
    private String heroHeadlineEn;
    private String heroSubtitleAr;
    private String heroSubtitleEn;
    private String heroCtaAr;
    private String heroCtaEn;

    private String aboutTextAr;
    private String aboutTextEn;

    private String whyTitleAr;
    private String whyTitleEn;

    @Size(min = 4, max = 4)
    private List<@Valid WhyChooseUsItemUpdate> whyChooseUsItems;

    private String footerTextAr;
    private String footerTextEn;

    @Pattern(regexp = "^[+0-9 ()-]{6,20}$", message = "Invalid phone number format")
    private String phone;

    @Pattern(regexp = "^[+0-9 ()-]{6,20}$", message = "Invalid WhatsApp number format")
    private String whatsappNumber;

    @Pattern(regexp = "^https?://.+$", message = "Must be a valid URL")
    private String instagramUrl;

    @Pattern(regexp = "^https?://.+$", message = "Must be a valid URL")
    private String facebookUrl;

    private String addressAr;
    private String addressEn;

    @Pattern(regexp = "^https?://.+$", message = "Must be a valid URL")
    private String googleMapsUrl;
}
```

- [ ] **Step 4: Implement the mapper**

```java
package com.shamsprinting.settings;

import com.shamsprinting.settings.dto.*;

import java.util.List;

public final class SiteSettingsMapper {

    private SiteSettingsMapper() {
    }

    public static WhyChooseUsItemDto toDto(WhyChooseUsItem item) {
        return new WhyChooseUsItemDto(
                item.getId(), item.getIconKey(), item.getTitleAr(), item.getTitleEn(),
                item.getDescriptionAr(), item.getDescriptionEn(), item.getDisplayOrder());
    }

    public static SiteSettingsPublicDto toPublicDto(WebsiteSettings s, List<WhyChooseUsItem> items) {
        List<WhyChooseUsItemDto> itemDtos = items.stream().map(SiteSettingsMapper::toDto).toList();
        return new SiteSettingsPublicDto(
                s.getHeroHeadlineAr(), s.getHeroHeadlineEn(),
                s.getHeroSubtitleAr(), s.getHeroSubtitleEn(),
                s.getHeroCtaAr(), s.getHeroCtaEn(),
                s.getHeroImageUrl(),
                s.getAboutTextAr(), s.getAboutTextEn(), s.getAboutImageUrl(),
                s.getWhyTitleAr(), s.getWhyTitleEn(),
                itemDtos,
                s.getFooterTextAr(), s.getFooterTextEn(),
                s.getPhone(), s.getWhatsappNumber(), s.getInstagramUrl(), s.getFacebookUrl(),
                s.getAddressAr(), s.getAddressEn(), s.getGoogleMapsUrl());
    }

    public static SiteSettingsAdminDto toAdminDto(WebsiteSettings s, List<WhyChooseUsItem> items) {
        List<WhyChooseUsItemDto> itemDtos = items.stream().map(SiteSettingsMapper::toDto).toList();
        return new SiteSettingsAdminDto(
                s.getHeroHeadlineAr(), s.getHeroHeadlineEn(),
                s.getHeroSubtitleAr(), s.getHeroSubtitleEn(),
                s.getHeroCtaAr(), s.getHeroCtaEn(),
                s.getHeroImageUrl(),
                s.getAboutTextAr(), s.getAboutTextEn(), s.getAboutImageUrl(),
                s.getWhyTitleAr(), s.getWhyTitleEn(),
                itemDtos,
                s.getFooterTextAr(), s.getFooterTextEn(),
                s.getPhone(), s.getWhatsappNumber(), s.getInstagramUrl(), s.getFacebookUrl(),
                s.getAddressAr(), s.getAddressEn(), s.getGoogleMapsUrl(),
                s.getUpdatedAt());
    }
}
```

- [ ] **Step 5: Implement the service**

```java
package com.shamsprinting.settings;

import com.shamsprinting.settings.dto.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class SiteSettingsService {

    private static final short SETTINGS_ID = 1;

    private final WebsiteSettingsRepository websiteSettingsRepository;
    private final WhyChooseUsItemRepository whyChooseUsItemRepository;

    public SiteSettingsService(
            WebsiteSettingsRepository websiteSettingsRepository,
            WhyChooseUsItemRepository whyChooseUsItemRepository) {
        this.websiteSettingsRepository = websiteSettingsRepository;
        this.whyChooseUsItemRepository = whyChooseUsItemRepository;
    }

    public SiteSettingsPublicDto getPublic() {
        WebsiteSettings settings = loadSettings();
        return SiteSettingsMapper.toPublicDto(settings, whyChooseUsItemRepository.findAllByOrderByDisplayOrderAsc());
    }

    public SiteSettingsAdminDto getAdmin() {
        WebsiteSettings settings = loadSettings();
        return SiteSettingsMapper.toAdminDto(settings, whyChooseUsItemRepository.findAllByOrderByDisplayOrderAsc());
    }

    @Transactional
    public SiteSettingsAdminDto update(SiteSettingsUpdateRequest request) {
        WebsiteSettings settings = loadSettings();
        settings.setHeroHeadlineAr(request.getHeroHeadlineAr());
        settings.setHeroHeadlineEn(request.getHeroHeadlineEn());
        settings.setHeroSubtitleAr(request.getHeroSubtitleAr());
        settings.setHeroSubtitleEn(request.getHeroSubtitleEn());
        settings.setHeroCtaAr(request.getHeroCtaAr());
        settings.setHeroCtaEn(request.getHeroCtaEn());
        settings.setAboutTextAr(request.getAboutTextAr());
        settings.setAboutTextEn(request.getAboutTextEn());
        settings.setWhyTitleAr(request.getWhyTitleAr());
        settings.setWhyTitleEn(request.getWhyTitleEn());
        settings.setFooterTextAr(request.getFooterTextAr());
        settings.setFooterTextEn(request.getFooterTextEn());
        settings.setPhone(request.getPhone());
        settings.setWhatsappNumber(request.getWhatsappNumber());
        settings.setInstagramUrl(request.getInstagramUrl());
        settings.setFacebookUrl(request.getFacebookUrl());
        settings.setAddressAr(request.getAddressAr());
        settings.setAddressEn(request.getAddressEn());
        settings.setGoogleMapsUrl(request.getGoogleMapsUrl());
        websiteSettingsRepository.save(settings);

        if (request.getWhyChooseUsItems() != null) {
            for (WhyChooseUsItemUpdate update : request.getWhyChooseUsItems()) {
                WhyChooseUsItem item = whyChooseUsItemRepository.findById(update.getId())
                        .orElseThrow(() -> new IllegalArgumentException(
                                "Unknown Why Choose Us item id: " + update.getId()));
                item.setIconKey(update.getIconKey());
                item.setTitleAr(update.getTitleAr());
                item.setTitleEn(update.getTitleEn());
                item.setDescriptionAr(update.getDescriptionAr());
                item.setDescriptionEn(update.getDescriptionEn());
                item.setDisplayOrder(update.getDisplayOrder());
                whyChooseUsItemRepository.save(item);
            }
        }

        List<WhyChooseUsItem> items = whyChooseUsItemRepository.findAllByOrderByDisplayOrderAsc();
        return SiteSettingsMapper.toAdminDto(settings, items);
    }

    private WebsiteSettings loadSettings() {
        return websiteSettingsRepository.findById(SETTINGS_ID)
                .orElseThrow(() -> new IllegalStateException(
                        "website_settings row is missing — migration V4 should have seeded it"));
    }
}
```

- [ ] **Step 6: Run and confirm it passes**

Run: `mvn -q test -Dtest=SiteSettingsServiceTest`
Expected: PASS.

- [ ] **Step 7: Write the failing admin controller test**

```java
package com.shamsprinting.settings;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.shamsprinting.common.GlobalExceptionHandler;
import com.shamsprinting.settings.dto.SiteSettingsAdminDto;
import com.shamsprinting.settings.dto.SiteSettingsUpdateRequest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Instant;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@WebMvcTest(controllers = AdminSiteSettingsController.class)
@AutoConfigureMockMvc(addFilters = false)
@Import(GlobalExceptionHandler.class)
class AdminSiteSettingsControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private SiteSettingsService siteSettingsService;

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Test
    void update_withValidPayload_returns200() throws Exception {
        SiteSettingsAdminDto response = new SiteSettingsAdminDto(
                null, null, null, null, null, null, null, null, null, null, null, null,
                List.of(), null, null, "+962790000000", null, null, null, null, null, null, Instant.now());
        when(siteSettingsService.update(any())).thenReturn(response);

        SiteSettingsUpdateRequest request = new SiteSettingsUpdateRequest();
        request.setPhone("+962790000000");

        mockMvc.perform(put("/api/admin/site-settings")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.phone").value("+962790000000"));
    }

    @Test
    void update_withInvalidPhone_returns400() throws Exception {
        SiteSettingsUpdateRequest request = new SiteSettingsUpdateRequest();
        request.setPhone("not-a-phone-number!!");

        mockMvc.perform(put("/api/admin/site-settings")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest());
    }
}
```

- [ ] **Step 8: Run and confirm it fails**

Run: `mvn -q test -Dtest=AdminSiteSettingsControllerTest`
Expected: FAIL — controllers don't exist.

- [ ] **Step 9: Implement the controllers**

```java
package com.shamsprinting.settings;

import com.shamsprinting.settings.dto.SiteSettingsPublicDto;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/site-settings")
public class SiteSettingsController {

    private final SiteSettingsService siteSettingsService;

    public SiteSettingsController(SiteSettingsService siteSettingsService) {
        this.siteSettingsService = siteSettingsService;
    }

    @GetMapping
    public SiteSettingsPublicDto get() {
        return siteSettingsService.getPublic();
    }
}
```

```java
package com.shamsprinting.settings;

import com.shamsprinting.settings.dto.SiteSettingsAdminDto;
import com.shamsprinting.settings.dto.SiteSettingsUpdateRequest;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/admin/site-settings")
public class AdminSiteSettingsController {

    private final SiteSettingsService siteSettingsService;

    public AdminSiteSettingsController(SiteSettingsService siteSettingsService) {
        this.siteSettingsService = siteSettingsService;
    }

    @GetMapping
    public SiteSettingsAdminDto get() {
        return siteSettingsService.getAdmin();
    }

    @PutMapping
    public SiteSettingsAdminDto update(@Valid @RequestBody SiteSettingsUpdateRequest request) {
        return siteSettingsService.update(request);
    }
}
```

- [ ] **Step 10: Run and confirm it passes**

Run: `mvn -q test -Dtest=AdminSiteSettingsControllerTest`
Expected: PASS.

- [ ] **Step 11: Commit**

```bash
git add backend/src/main/java/com/shamsprinting/settings backend/src/test/java/com/shamsprinting/settings
git commit -m "feat(backend): add Website Settings service and controllers"
```

---

## Task 16: Dashboard summary endpoint

**Files:**
- Create: `backend/src/main/java/com/shamsprinting/dashboard/dto/DashboardSummaryDto.java`
- Create: `backend/src/main/java/com/shamsprinting/dashboard/DashboardService.java`
- Create: `backend/src/main/java/com/shamsprinting/dashboard/AdminDashboardController.java`
- Test: `backend/src/test/java/com/shamsprinting/dashboard/DashboardServiceTest.java`

**Interfaces:**
- Consumes: `CategoryRepository` (Task 8), `ProductRepository` (Task 9), `ProductMapper.toAdminDto` (Task 12).
- Produces: `GET /api/admin/dashboard/summary`.

- [ ] **Step 1: Write the failing service test**

```java
package com.shamsprinting.dashboard;

import com.shamsprinting.category.CategoryRepository;
import com.shamsprinting.product.Product;
import com.shamsprinting.product.ProductRepository;
import com.shamsprinting.category.Category;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class DashboardServiceTest {

    @Mock
    private CategoryRepository categoryRepository;

    @Mock
    private ProductRepository productRepository;

    private DashboardService service;

    @BeforeEach
    void setUp() {
        service = new DashboardService(categoryRepository, productRepository);
    }

    @Test
    void getSummary_aggregatesRealRepositoryData() {
        Category category = Category.builder().nameAr("فئة").nameEn("Cat").build();
        Product recent = Product.builder().category(category).nameAr("م").nameEn("Recent").isActive(true).build();
        Product featured = Product.builder().category(category).nameAr("م").nameEn("Featured").isActive(true).isFeatured(true).build();

        when(categoryRepository.count()).thenReturn(3L);
        when(productRepository.count()).thenReturn(10L);
        when(productRepository.findTop5ByOrderByCreatedAtDesc()).thenReturn(List.of(recent));
        when(productRepository.findByIsActiveTrueAndIsFeaturedTrueOrderByDisplayOrderAsc()).thenReturn(List.of(featured));

        var summary = service.getSummary();

        assertThat(summary.totalCategories()).isEqualTo(3L);
        assertThat(summary.totalProducts()).isEqualTo(10L);
        assertThat(summary.recentProducts()).extracting("nameEn").containsExactly("Recent");
        assertThat(summary.featuredProducts()).extracting("nameEn").containsExactly("Featured");
    }
}
```

- [ ] **Step 2: Run and confirm it fails**

Run: `mvn -q test -Dtest=DashboardServiceTest`
Expected: FAIL — `DashboardService`, `DashboardSummaryDto` don't exist.

- [ ] **Step 3: Implement the DTO and service**

```java
package com.shamsprinting.dashboard.dto;

import com.shamsprinting.product.dto.ProductAdminDto;

import java.util.List;

public record DashboardSummaryDto(
        long totalCategories,
        long totalProducts,
        List<ProductAdminDto> recentProducts,
        List<ProductAdminDto> featuredProducts) {
}
```

```java
package com.shamsprinting.dashboard;

import com.shamsprinting.category.CategoryRepository;
import com.shamsprinting.dashboard.dto.DashboardSummaryDto;
import com.shamsprinting.product.ProductMapper;
import com.shamsprinting.product.ProductRepository;
import org.springframework.stereotype.Service;

@Service
public class DashboardService {

    private final CategoryRepository categoryRepository;
    private final ProductRepository productRepository;

    public DashboardService(CategoryRepository categoryRepository, ProductRepository productRepository) {
        this.categoryRepository = categoryRepository;
        this.productRepository = productRepository;
    }

    public DashboardSummaryDto getSummary() {
        return new DashboardSummaryDto(
                categoryRepository.count(),
                productRepository.count(),
                productRepository.findTop5ByOrderByCreatedAtDesc().stream().map(ProductMapper::toAdminDto).toList(),
                productRepository.findByIsActiveTrueAndIsFeaturedTrueOrderByDisplayOrderAsc().stream()
                        .map(ProductMapper::toAdminDto).toList());
    }
}
```

- [ ] **Step 4: Run and confirm it passes**

Run: `mvn -q test -Dtest=DashboardServiceTest`
Expected: PASS.

- [ ] **Step 5: Implement the controller**

```java
package com.shamsprinting.dashboard;

import com.shamsprinting.dashboard.dto.DashboardSummaryDto;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin/dashboard")
public class AdminDashboardController {

    private final DashboardService dashboardService;

    public AdminDashboardController(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    @GetMapping("/summary")
    public DashboardSummaryDto summary() {
        return dashboardService.getSummary();
    }
}
```

- [ ] **Step 6: Run the full test suite**

Run: `mvn -q test`
Expected: PASS — every test from Tasks 1–16 passes together.

- [ ] **Step 7: Commit**

```bash
git add backend/src/main/java/com/shamsprinting/dashboard backend/src/test/java/com/shamsprinting/dashboard
git commit -m "feat(backend): add admin dashboard summary endpoint"
```

---

## Task 17: Final verification

**Files:**
- Modify: `README.md` (mark Phase 1 complete, add manual verification notes)

**Interfaces:**
- Consumes: the entire backend built in Tasks 1–16.
- Produces: a verified, runnable backend satisfying every Phase 1 acceptance criterion in `IMPLEMENTATION_PLAN.md`.

- [ ] **Step 1: Run the full automated test suite from a clean state**

Run (from `backend/`): `mvn clean test`
Expected: `BUILD SUCCESS`, all tests across every task pass, Flyway applies `V1`–`V4` cleanly against the real `shams_printing` database.

- [ ] **Step 2: Run a full build**

Run: `mvn clean verify`
Expected: `BUILD SUCCESS` and `backend/target/backend-0.1.0.jar` is produced.

- [ ] **Step 3: Manually smoke-test the running application**

Run: `mvn spring-boot:run` (leave running in its own terminal), then in another terminal:

```bash
curl -i http://localhost:8080/api/categories
# Expect: 200, []

curl -i http://localhost:8080/api/site-settings
# Expect: 200, JSON with the seeded (empty-text) settings and 4 whyChooseUsItems

curl -i -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"<ADMIN_BOOTSTRAP_USERNAME>","password":"<ADMIN_BOOTSTRAP_PASSWORD>"}'
# Expect: 200, { "accessToken": "...", ... }

curl -i http://localhost:8080/api/admin/categories
# Expect: 401 (no Authorization header)

curl -i http://localhost:8080/api/admin/dashboard/summary \
  -H "Authorization: Bearer <accessToken from login>"
# Expect: 200, { "totalCategories": 0, "totalProducts": 0, "recentProducts": [], "featuredProducts": [] }
```

Stop the server with Ctrl+C once all five checks match.

- [ ] **Step 4: Update the README's status section**

In `README.md`, replace the final `## Status` section's single sentence with:

```markdown
## Status
Phase 0 (workspace setup) and Phase 1 (backend foundation — admin auth, Category/Product/Website Settings domains, exception handling, CORS, dashboard summary) are complete and verified against a real local PostgreSQL database. See `docs/superpowers/plans/2026-12-07-phase1-backend-foundation.md` for the detailed task-by-task record. Phase 2 (Cloudinary image integration) is next.
```

- [ ] **Step 5: Commit**

```bash
git add README.md
git commit -m "docs: mark Phase 1 backend foundation complete"
```

