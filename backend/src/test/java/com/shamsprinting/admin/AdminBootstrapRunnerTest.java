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
