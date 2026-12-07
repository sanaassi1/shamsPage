package com.shamsprinting.security;

import com.shamsprinting.admin.Admin;
import com.shamsprinting.admin.AdminRepository;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class AdminUserDetailsService implements UserDetailsService {

    private final AdminRepository adminRepository;

    public AdminUserDetailsService(AdminRepository adminRepository) {
        this.adminRepository = adminRepository;
    }

    @Override
    public UserDetails loadUserByUsername(String username) {
        Admin admin = adminRepository.findByUsername(username)
                .filter(Admin::isEnabled)
                .orElseThrow(() -> new UsernameNotFoundException("Admin not found: " + username));
        return new User(admin.getUsername(), admin.getPasswordHash(),
                List.of(new SimpleGrantedAuthority("ROLE_ADMIN")));
    }
}
