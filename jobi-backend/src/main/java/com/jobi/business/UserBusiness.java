
package com.jobi.business;

import java.util.List;
import java.util.Set;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.jobi.dto.request.UserRequest;
import com.jobi.entity.Role;
import com.jobi.entity.User;
import com.jobi.repository.RoleRepository;
import com.jobi.repository.UserRepository;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class UserBusiness {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;

    @Transactional(readOnly = true)
    public List<User> listUsers() {
        return userRepository.findAll();
    }

    @Transactional(readOnly = true)
    public User findById(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new RuntimeException(
                        "No se encontró el usuario con ID: " + id));
    }

    @Transactional(readOnly = true)
    public User findByEmail(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException(
                        "No se encontró el usuario con correo: " + email));
    }

    @Transactional(readOnly = true)
    public boolean emailExists(String email) {
        return userRepository.existsByEmail(email);
    }

    @Transactional
    public User registerUser(UserRequest request) {

        if (emailExists(request.getEmail())) {
            throw new IllegalArgumentException(
                    "El correo electrónico ya se encuentra registrado");
        }

        String accountType = request.getAccountType();

        if (!"TRABAJADOR".equals(accountType)
                && !"EMPLEADOR".equals(accountType)) {
            throw new IllegalArgumentException(
                    "El tipo de cuenta debe ser TRABAJADOR o EMPLEADOR");
        }

        Role role = roleRepository.findByName(accountType)
                .orElseThrow(() -> new RuntimeException(
                        "No existe el rol " + accountType));

        User user = User.builder()
                .name(request.getFirstName())
                .lastName(request.getLastName())
                .email(request.getEmail())
                .passwordHash(passwordEncoder.encode(request.getPassword()))
                .phone(request.getPhone())
                .active(true)
                .roles(Set.of(role))
                .build();

        return userRepository.save(user);
    }
}
