
package com.jobi.business;

import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

import com.jobi.dto.request.EmployerProfileRequest;
import com.jobi.entity.EmployerProfile;
import com.jobi.entity.User;
import com.jobi.repository.EmployerProfileRepository;
import com.jobi.repository.UserRepository;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class EmployerProfileBusiness {

    private final EmployerProfileRepository employerProfileRepository;
    private final UserRepository userRepository;

    @Transactional
    public EmployerProfile createProfile(
            String email,
            EmployerProfileRequest request) {

        User user = getAuthenticatedUser(email);
        if (!hasRole(user, "EMPLEADOR")
                || !user.getId().equals(request.getUserId())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Solo puedes crear tu propio perfil de empleador");
        }

        if (employerProfileRepository.existsByUserId(user.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "El usuario ya tiene un perfil de empleador");
        }

        EmployerProfile profile = EmployerProfile.builder()
                .user(user)
                .employerType(request.getEmployerType())
                .companyName(request.getCompanyName())
                .ruc(request.getRuc())
                .description(request.getDescription())
                .address(request.getAddress())
                .location(request.getLocation())
                .build();

        return employerProfileRepository.save(profile);
    }

    @Transactional(readOnly = true)
    public EmployerProfile findByUser(String email, Long userId) {

        User user = getAuthenticatedUser(email);
        if (!hasRole(user, "ADMIN")
                && (!hasRole(user, "EMPLEADOR")
                        || !user.getId().equals(userId))) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "No tienes permiso para consultar este perfil de empleador");
        }

        return employerProfileRepository.findByUserId(userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "No se encontró el perfil del empleador"));
    }

    @Transactional
    public EmployerProfile updateProfile(
            String email,
            EmployerProfileRequest request) {

        User user = getAuthenticatedUser(email);
        if (!hasRole(user, "EMPLEADOR")) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Solo un empleador puede actualizar su perfil");
        }

        EmployerProfile profile = employerProfileRepository.findByUserId(user.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "No se encontró el perfil del empleador"));

        profile.setEmployerType(request.getEmployerType().trim());
        profile.setCompanyName(request.getCompanyName());
        profile.setRuc(request.getRuc());
        profile.setDescription(request.getDescription());
        profile.setAddress(request.getAddress());
        profile.setLocation(request.getLocation());

        return employerProfileRepository.saveAndFlush(profile);
    }

    private User getAuthenticatedUser(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "No se encontró el usuario autenticado"));
        if (!Boolean.TRUE.equals(user.getActive())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "La cuenta se encuentra desactivada");
        }
        return user;
    }

    private boolean hasRole(User user, String roleName) {
        return user.getRoles().stream()
                .anyMatch(role -> roleName.equals(role.getName()));
    }
}
