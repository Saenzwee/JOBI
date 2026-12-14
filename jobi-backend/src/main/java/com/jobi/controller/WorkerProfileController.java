package com.jobi.controller;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.jobi.service.WorkerProfileService;
import com.jobi.dto.request.WorkerProfileRequest;
import com.jobi.dto.response.WorkerProfileResponse;
import com.jobi.entity.WorkerProfile;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/worker-profiles")
@RequiredArgsConstructor
@PreAuthorize("hasRole('TRABAJADOR')")
@Tag(name = "Worker Profiles")
public class WorkerProfileController {

    private final WorkerProfileService workerProfileService;



    @PostMapping("/me")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(
            operationId = "createMyWorkerProfile",
            summary = "Crear el perfil del trabajador",
            security = @SecurityRequirement(name = "bearerAuth"))
    public WorkerProfileResponse createMyProfile(
            @AuthenticationPrincipal UserDetails userDetails,
            @Valid @RequestBody WorkerProfileRequest request) {

        WorkerProfile profile =
                workerProfileService.createProfile(
                        userDetails.getUsername(),
                        request
                );

        return toResponse(profile);
    }



    @GetMapping("/me")
    @Operation(
            operationId = "getMyWorkerProfile",
            summary = "Consultar el perfil del trabajador",
            security = @SecurityRequirement(name = "bearerAuth"))
    public WorkerProfileResponse getMyProfile(
            @AuthenticationPrincipal UserDetails userDetails) {

        WorkerProfile profile =
                workerProfileService.getMyProfile(
                        userDetails.getUsername()
                );

        return toResponse(profile);
    }


    @PutMapping("/me")
    @Operation(
            operationId = "updateMyWorkerProfile",
            summary = "Actualizar el perfil del trabajador",
            security = @SecurityRequirement(name = "bearerAuth"))
    public WorkerProfileResponse updateMyProfile(
            @AuthenticationPrincipal UserDetails userDetails,
            @Valid @RequestBody WorkerProfileRequest request) {

        WorkerProfile profile =
                workerProfileService.updateProfile(
                        userDetails.getUsername(),
                        request
                );

        return toResponse(profile);
    }


    private WorkerProfileResponse toResponse(
            WorkerProfile profile) {

        return WorkerProfileResponse.builder()
                .id(profile.getId())
                .userId(profile.getUser().getId())
                .occupation(profile.getOccupation())
                .description(profile.getDescription())
                .skills(profile.getSkills())
                .experience(profile.getExperience())
                .practicalExperience(profile.getPracticalExperience())
                .location(profile.getLocation())
                .availability(profile.getAvailability())
                .updatedAt(profile.getUpdatedAt())
                .build();
    }

}