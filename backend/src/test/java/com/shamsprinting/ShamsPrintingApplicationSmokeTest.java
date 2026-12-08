package com.shamsprinting;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest
class ShamsPrintingApplicationSmokeTest extends AbstractPostgresIntegrationTest {

    @Test
    void contextLoads() {
        // Intentionally empty: a successful context load (incl. Flyway migrating the
        // Testcontainers-provided Postgres instance) is the assertion.
    }
}
