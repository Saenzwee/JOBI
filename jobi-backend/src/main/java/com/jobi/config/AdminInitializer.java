package com.jobi.config;

import java.util.Set;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

import com.jobi.entity.Role;
import com.jobi.entity.User;
import com.jobi.repository.RoleRepository;
import com.jobi.repository.UserRepository;

import lombok.RequiredArgsConstructor;

@Configuration
@RequiredArgsConstructor
public class AdminInitializer {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${jobi.admin.email:}")
    private String adminEmail;

    @Value("${jobi.admin.password:}")
    private String adminPassword;

    @Bean
    CommandLineRunner createAdmin() {
        return args -> {

            if (adminEmail.isBlank() || adminPassword.isBlank()) {
                return;
            }

            if (userRepository.existsByEmail(adminEmail)) {
                System.out.println("El administrador ya existe.");
                return;
            }

            Role adminRole = roleRepository.findByName("ADMIN")
                    .orElseThrow(() ->
                        new IllegalStateException("No existe el rol ADMIN"));

            User admin = User.builder()
                    .name("Administrador")
                    .lastName("JOBI")
                    .email(adminEmail)
                    .passwordHash(passwordEncoder.encode(adminPassword))
                    .active(true)
                    .roles(Set.of(adminRole))
                    .build();

            userRepository.save(admin);

            System.out.println("ADMINISTRADOR JOBI CREADO");
        };
    }
}