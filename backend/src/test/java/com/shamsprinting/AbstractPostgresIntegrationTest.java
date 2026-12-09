package com.shamsprinting;

import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.test.context.TestPropertySource;
import org.testcontainers.containers.PostgreSQLContainer;

/**
 * Shared base for any @SpringBootTest that needs a real database. @ServiceConnection
 * auto-configures spring.datasource.* from the running container, so these tests no
 * longer depend on ${DB_URL} resolving to a real, externally-managed Postgres instance —
 * only on Docker being available to run the container.
 *
 * Deliberately NOT using @Testcontainers/@Container: that annotation pair ties the
 * container's lifecycle to each individual test CLASS (stopped after every class), while
 * Spring's test-context cache shares one ApplicationContext/DataSource across multiple
 * @SpringBootTest classes with identical configuration — the cached context would end up
 * pointing at a container another class already stopped. A static-initializer singleton
 * starts the container once, keeps it running for every test class in the JVM, and is
 * reaped by Testcontainers' own Ryuk sidecar container at JVM exit.
 *
 * The @TestPropertySource values below stand in for the handful of @Value placeholders
 * that are normally sourced from a developer's local backend/.env (via spring-dotenv) and
 * have no defaults — admin bootstrap credentials, the JWT signing secret, and ImageKit
 * keys. A fresh clone only has backend/.env.example, not a populated backend/.env, so
 * without these, any full-context test would fail with "Could not resolve placeholder"
 * before ever reaching the database. These are safe, clearly-fake values for tests only.
 *
 * app.jwt.secret must be valid standard Base64 (JwtService feeds it through
 * io.jsonwebtoken.io.Decoders.BASE64, which rejects characters like '-' outside the
 * standard Base64 alphabet) and must decode to at least 32 bytes / 256 bits, since
 * JwtService signs with HS256 and jjwt's Keys.hmacShaKeyFor() throws WeakKeyException
 * below that. The value below is the Base64 encoding of the 52-byte literal
 * "test-jwt-secret-at-least-32-characters-long-for-hmac".
 */
@TestPropertySource(properties = {
    "app.admin-bootstrap.username=test-admin",
    "app.admin-bootstrap.password=test-admin-password-123",
    "app.jwt.secret=dGVzdC1qd3Qtc2VjcmV0LWF0LWxlYXN0LTMyLWNoYXJhY3RlcnMtbG9uZy1mb3ItaG1hYw==",
    "app.imagekit.private-key=test-imagekit-private-key",
    "app.imagekit.public-key=test-imagekit-public-key",
    "app.imagekit.url-endpoint=https://ik.imagekit.io/test",
})
public abstract class AbstractPostgresIntegrationTest {

    @ServiceConnection
    static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:16-alpine");

    static {
        POSTGRES.start();
    }
}
