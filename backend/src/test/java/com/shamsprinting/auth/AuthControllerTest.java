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
    void me_returnsAuthenticatedIdentity() throws Exception {
        // addFilters = false means the Spring Security filter chain never runs, so
        // @WithMockUser's SecurityContext (populated via a session round-trip that
        // only a running filter chain restores) never reaches the controller's
        // Authentication parameter. Set the request principal directly instead --
        // Spring MVC resolves Authentication/Principal parameters from
        // request.getUserPrincipal(), independent of the security filter chain.
        Authentication authentication = new UsernamePasswordAuthenticationToken("owner", null);

        mockMvc.perform(get("/api/auth/me").principal(authentication))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value("owner"))
                .andExpect(jsonPath("$.authenticated").value(true));
    }
}
