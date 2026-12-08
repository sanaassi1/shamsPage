package com.shamsprinting;

import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

/**
 * Shared base for any @SpringBootTest that needs a real database. @ServiceConnection
 * auto-configures spring.datasource.* from the running container, so these tests no
 * longer depend on ${DB_URL} resolving to a real, externally-managed Postgres instance —
 * only on Docker being available to run the container.
 */
@Testcontainers
public abstract class AbstractPostgresIntegrationTest {

    @Container
    @ServiceConnection
    static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:16-alpine");
}
