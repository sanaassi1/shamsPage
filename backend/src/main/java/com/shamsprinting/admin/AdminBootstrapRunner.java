package com.shamsprinting.admin;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
public class AdminBootstrapRunner implements ApplicationRunner {

    private final AdminRepository adminRepository;
    private final PasswordEncoder passwordEncoder;
    private final String bootstrapUsername;
    private final String bootstrapPassword;

    public AdminBootstrapRunner(
            AdminRepository adminRepository,
            PasswordEncoder passwordEncoder,
            @Value("${app.admin-bootstrap.username}") String bootstrapUsername,
            @Value("${app.admin-bootstrap.password}") String bootstrapPassword) {
        this.adminRepository = adminRepository;
        this.passwordEncoder = passwordEncoder;
        this.bootstrapUsername = bootstrapUsername;
        this.bootstrapPassword = bootstrapPassword;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (adminRepository.count() > 0) {
            return;
        }
        Admin admin = Admin.builder()
                .username(bootstrapUsername)
                .passwordHash(passwordEncoder.encode(bootstrapPassword))
                .enabled(true)
                .build();
        adminRepository.save(admin);
    }
}
