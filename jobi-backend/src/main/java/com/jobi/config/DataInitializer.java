
package com.jobi.config;

import java.util.List;

import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import com.jobi.entity.Role;
import com.jobi.repository.RoleRepository;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class DataInitializer implements CommandLineRunner {

    private final RoleRepository roleRepository;

    @Override
    public void run(String... args) {

        List<Role> roles = List.of(
            Role.builder()
                .name("TRABAJADOR")
                .description("Persona que busca oportunidades laborales")
                .build(),

            Role.builder()
                .name("EMPLEADOR")
                .description("Persona o empresa que publica ofertas laborales")
                .build(),

            Role.builder()
                .name("ADMIN")
                .description("Administrador de la plataforma JOBI")
                .build()
        );

        for (Role role : roles) {
            if (!roleRepository.existsByName(role.getName())) {
                roleRepository.save(role);
            }
        }

        System.out.println("Roles iniciales de JOBI verificados correctamente.");
    }
}
