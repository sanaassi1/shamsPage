package com.shamsprinting.auth;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.shamsprinting.admin.AdminPasswordService;
import com.shamsprinting.auth.dto.LoginRequest;
import com.shamsprinting.common.FieldValidationException;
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

    @MockBean
    private AdminPasswordService adminPasswordService;

    private static final Authentication OWNER = new UsernamePasswordAuthenticationToken("owner", null);

    private static String changeBody(String current, String next) {
        return "{\"currentPassword\":\"" + current + "\",\"newPassword\":\"" + next + "\"}";
    }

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

    @Test
    void changePassword_valid_returns204AndDelegates() throws Exception {
        mockMvc.perform(post("/api/auth/change-password").principal(OWNER)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(changeBody("old-password-123", "new-password-456")))
                .andExpect(status().isNoContent());

        verify(adminPasswordService).changePassword("owner", "old-password-123", "new-password-456");
    }

    @Test
    void changePassword_shortNewPassword_returns400WithFieldError() throws Exception {
        mockMvc.perform(post("/api/auth/change-password").principal(OWNER)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(changeBody("old-password-123", "short")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors[0].field").value("newPassword"));
        verifyNoInteractions(adminPasswordService);
    }

    @Test
    void changePassword_blankNewPassword_returns400() throws Exception {
        mockMvc.perform(post("/api/auth/change-password").principal(OWNER)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(changeBody("old-password-123", "            ")))
                .andExpect(status().isBadRequest());
        verifyNoInteractions(adminPasswordService);
    }

    @Test
    void changePassword_wrongCurrent_returns400OnCurrentPassword() throws Exception {
        doThrow(new FieldValidationException("currentPassword", "Current password is incorrect"))
                .when(adminPasswordService).changePassword(any(), any(), any());

        mockMvc.perform(post("/api/auth/change-password").principal(OWNER)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(changeBody("wrong-password", "new-password-456")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"))
                .andExpect(jsonPath("$.fieldErrors[0].field").value("currentPassword"));
    }
}
