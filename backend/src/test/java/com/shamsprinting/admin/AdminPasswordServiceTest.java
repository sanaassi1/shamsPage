package com.shamsprinting.admin;

import com.shamsprinting.common.FieldValidationException;
import com.shamsprinting.common.ResourceNotFoundException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class AdminPasswordServiceTest {

    private final PasswordEncoder passwordEncoder = new BCryptPasswordEncoder();
    private AdminRepository adminRepository;
    private AdminPasswordService service;
    private Admin admin;

    @BeforeEach
    void setUp() {
        adminRepository = mock(AdminRepository.class);
        service = new AdminPasswordService(adminRepository, passwordEncoder);
        admin = Admin.builder()
                .username("owner")
                .passwordHash(passwordEncoder.encode("old-password-123"))
                .enabled(true)
                .build();
        when(adminRepository.findByUsername("owner")).thenReturn(Optional.of(admin));
    }

    @Test
    void changePassword_withCorrectCurrent_savesNewHash() {
        service.changePassword("owner", "old-password-123", "new-password-456");

        assertThat(passwordEncoder.matches("new-password-456", admin.getPasswordHash())).isTrue();
        verify(adminRepository).save(admin);
    }

    @Test
    void changePassword_withWrongCurrent_throwsFieldErrorOnCurrentPassword() {
        assertThatThrownBy(() -> service.changePassword("owner", "not-my-password", "new-password-456"))
                .isInstanceOf(FieldValidationException.class)
                .extracting("field").isEqualTo("currentPassword");
        verify(adminRepository, never()).save(any());
    }

    @Test
    void changePassword_withSameAsCurrent_throwsFieldErrorOnNewPassword() {
        assertThatThrownBy(() -> service.changePassword("owner", "old-password-123", "old-password-123"))
                .isInstanceOf(FieldValidationException.class)
                .extracting("field").isEqualTo("newPassword");
        verify(adminRepository, never()).save(any());
    }

    @Test
    void changePassword_unknownUser_throws() {
        when(adminRepository.findByUsername("ghost")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.changePassword("ghost", "old-password-123", "new-password-456"))
                .isInstanceOf(ResourceNotFoundException.class);
    }
}
