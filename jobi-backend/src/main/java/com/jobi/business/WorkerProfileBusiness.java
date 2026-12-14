
package com.jobi.business;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.jobi.dto.request.WorkerProfileRequest;
import com.jobi.entity.User;
import com.jobi.entity.WorkerProfile;
import com.jobi.repository.UserRepository;
import com.jobi.repository.WorkerProfileRepository;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class WorkerProfileBusiness {

    private final WorkerProfileRepository workerProfileRepository;
    private final UserRepository userRepository;

    private User getAuthenticatedUser(String email) {

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "No se encontró el usuario autenticado"));

        boolean isWorker = user.getRoles()
                .stream()
                .anyMatch(role ->
                        "TRABAJADOR".equals(role.getName()));

        if (!Boolean.TRUE.equals(user.getActive()) || !isWorker) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "El usuario no tiene permisos para gestionar perfiles de trabajadores");
        }

        return user;
    }

    @Transactional
    public WorkerProfile createProfile(
            String email,
            WorkerProfileRequest request) {

        User user = getAuthenticatedUser(email);

        if (workerProfileRepository.existsByUserId(user.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "El usuario ya tiene un perfil de trabajador");
        }

        WorkerProfile profile = WorkerProfile.builder()
                .user(user)
                .occupation(request.getOccupation().trim())
                .description(request.getDescription())
                .skills(request.getSkills())
                .experience(request.getExperience())
                .practicalExperience(request.getPracticalExperience())
                .location(request.getLocation())
                .availability(request.getAvailability())
                .build();

        return workerProfileRepository.save(profile);
    }

    @Transactional(readOnly = true)
    public WorkerProfile getMyProfile(String email) {

        User user = getAuthenticatedUser(email);

        return findByUser(user.getId());
    }

    @Transactional
    public WorkerProfile updateProfile(
            String email,
            WorkerProfileRequest request) {

        User user = getAuthenticatedUser(email);

        WorkerProfile profile = findByUser(user.getId());

        profile.setOccupation(request.getOccupation().trim());
        profile.setDescription(request.getDescription());
        profile.setSkills(request.getSkills());
        profile.setExperience(request.getExperience());
        profile.setPracticalExperience(request.getPracticalExperience());
        profile.setLocation(request.getLocation());
        profile.setAvailability(request.getAvailability());

        return workerProfileRepository.saveAndFlush(profile);
    }

    @Transactional(readOnly = true)
    public WorkerProfile findByUser(Long userId) {

        return workerProfileRepository.findByUserId(userId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "No se encontró el perfil del trabajador"));
    }
}
