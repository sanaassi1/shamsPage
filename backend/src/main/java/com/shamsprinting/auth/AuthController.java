package com.shamsprinting.auth;

import com.shamsprinting.admin.AdminPasswordService;
import com.shamsprinting.auth.dto.ChangePasswordRequest;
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
    private final AdminPasswordService adminPasswordService;

    public AuthController(AuthenticationManager authenticationManager, JwtService jwtService,
                          AdminPasswordService adminPasswordService) {
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
        this.adminPasswordService = adminPasswordService;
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

    @PostMapping("/change-password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void changePassword(@Valid @RequestBody ChangePasswordRequest request, Authentication authentication) {
        // Existing tokens stay valid until they expire (30 min); see the change-password design doc.
        adminPasswordService.changePassword(
                authentication.getName(), request.getCurrentPassword(), request.getNewPassword());
    }

    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logout() {
        // Stateless JWT: nothing to invalidate server-side; the client discards the token.
        // Documented trade-off: no refresh-token/blacklist mechanism — tokens simply expire.
    }
}
