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
