
package com.jobi.controller;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.jobi.service.EmployerProfileService;
import com.jobi.dto.request.EmployerProfileRequest;
import com.jobi.dto.response.EmployerProfileResponse;
import com.jobi.entity.EmployerProfile;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/employer-profiles")
@RequiredArgsConstructor
@Tag(name = "Employer Profiles")
public class EmployerProfileController {

    private final EmployerProfileService employerProfileService;

    @PostMapping
    @PreAuthorize("hasRole('EMPLEADOR')")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(
            operationId = "createEmployerProfile",
            summary = "Crear el perfil del empleador",
            security = @SecurityRequirement(name = "bearerAuth"))
    public EmployerProfileResponse createProfile(
            @AuthenticationPrincipal UserDetails userDetails,
            @Valid @RequestBody EmployerProfileRequest request) {

        EmployerProfile profile = employerProfileService.createProfile(
                userDetails.getUsername(),
                request);

        return toResponse(profile);
    }

    @GetMapping("/user/{userId}")
    @PreAuthorize("hasAnyRole('EMPLEADOR', 'ADMIN')")
    @Operation(
            operationId = "findEmployerProfileByUserId",
            summary = "Consultar un perfil de empleador",
            security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<EmployerProfileResponse> findByUser(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable Long userId) {

        EmployerProfile profile =
                employerProfileService.findByUser(
                        userDetails.getUsername(),
                        userId);

        return ResponseEntity.ok(toResponse(profile));
    }

    @PutMapping("/me")
    @PreAuthorize("hasRole('EMPLEADOR')")
    @Operation(
            operationId = "updateMyEmployerProfile",
            summary = "Actualizar el perfil del empleador",
            security = @SecurityRequirement(name = "bearerAuth"))
    public EmployerProfileResponse updateMyProfile(
            @AuthenticationPrincipal UserDetails userDetails,
            @Valid @RequestBody EmployerProfileRequest request) {

        EmployerProfile profile = employerProfileService.updateProfile(
                userDetails.getUsername(),
                request);

        return toResponse(profile);
    }

    private EmployerProfileResponse toResponse(
            EmployerProfile profile) {

        return EmployerProfileResponse.builder()
                .id(profile.getId())
                .userId(profile.getUser().getId())
                .employerType(profile.getEmployerType())
                .companyName(profile.getCompanyName())
                .ruc(profile.getRuc())
                .description(profile.getDescription())
                .address(profile.getAddress())
                .location(profile.getLocation())
                .updatedAt(profile.getUpdatedAt())
                .build();
    }
}
