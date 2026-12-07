package com.shamsprinting.config;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.web.cors.CorsConfiguration;

import static org.assertj.core.api.Assertions.assertThat;

class CorsConfigTest {

    @Test
    void allowedOriginsAreParsedFromCommaSeparatedProperty() {
        CorsConfig config = new CorsConfig("http://localhost:4200, https://shamsprinting.example");

        MockHttpServletRequest request = new MockHttpServletRequest();
        request.setRequestURI("/api/categories");

        CorsConfiguration resolved = config.corsConfigurationSource()
                .getCorsConfiguration(request);

        assertThat(resolved.getAllowedOrigins())
                .containsExactly("http://localhost:4200", "https://shamsprinting.example");
        assertThat(resolved.getAllowedMethods()).contains("GET", "POST", "PUT", "PATCH", "DELETE");
    }
}
