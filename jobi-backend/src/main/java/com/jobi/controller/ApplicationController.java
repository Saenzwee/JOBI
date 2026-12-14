package com.jobi.controller;

import java.util.List;
import java.nio.charset.StandardCharsets;

import org.springframework.http.ContentDisposition;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import com.jobi.service.ApplicationService;
import com.jobi.dto.request.ApplicationStatusRequest;
import com.jobi.dto.request.ApplicationRequest;
import com.jobi.dto.response.ApplicationResponse;
import com.jobi.dto.response.ApplicationCvDownload;
import com.jobi.entity.Application;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/applications")
@RequiredArgsConstructor
@Tag(name = "Applications and CV Documents")
public class ApplicationController {

    private final ApplicationService applicationService;

    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    @PreAuthorize("hasRole('TRABAJADOR')")
    @Operation(
            operationId = "createApplication",
            summary = "Crear una postulación sin documento",
            security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<ApplicationResponse> createApplication(
            @AuthenticationPrincipal UserDetails userDetails,
            @Valid @RequestBody ApplicationRequest request) {

        Application application =
                applicationService.createApplication(
                        userDetails.getUsername(),
                        request,
                        null);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(toResponse(application));
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('TRABAJADOR')")
    @Operation(
            operationId = "createApplicationWithCv",
            summary = "Crear una postulación con documento CV",
            security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<ApplicationResponse> createMultipartApplication(
            @AuthenticationPrincipal UserDetails userDetails,
            @Parameter(description = "Datos JSON de la postulación")
            @Valid @RequestPart("request") ApplicationRequest request,
            @Parameter(
                    description = "CV en formato PDF; obligatorio para ofertas formales",
                    schema = @Schema(type = "string", format = "binary"))
            @RequestPart(value = "cv", required = false)
                    MultipartFile cvFile) {

        Application application =
                applicationService.createApplication(
                        userDetails.getUsername(),
                        request,
                        cvFile);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(toResponse(application));
    }

    @GetMapping("/me")
    @PreAuthorize("hasRole('TRABAJADOR')")
    @Operation(
            operationId = "listMyApplications",
            summary = "Listar mis postulaciones",
            security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<List<ApplicationResponse>>
            listMyApplications(
                    @AuthenticationPrincipal UserDetails userDetails) {

        List<ApplicationResponse> applications =
                applicationService.listMyApplications(
                        userDetails.getUsername())
                        .stream()
                        .map(this::toResponse)
                        .toList();

        return ResponseEntity.ok(applications);
    }

    @GetMapping("/me/{id}")
    @PreAuthorize("hasRole('TRABAJADOR')")
    @Operation(
            operationId = "findMyApplication",
            summary = "Consultar una de mis postulaciones",
            security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<ApplicationResponse> findMyApplication(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable Long id) {

        Application application =
                applicationService.findMyApplication(
                        userDetails.getUsername(),
                        id);

        return ResponseEntity.ok(
                toResponse(application));
    }

    @PatchMapping("/me/{id}/cancel")
    @PreAuthorize("hasRole('TRABAJADOR')")
    @Operation(
            operationId = "cancelMyApplication",
            summary = "Cancelar una postulación propia",
            security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<ApplicationResponse> cancelMyApplication(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable Long id) {

        Application application =
                applicationService.cancelMyApplication(
                        userDetails.getUsername(),
                        id);

        return ResponseEntity.ok(
                toResponse(application));
    }

    @PutMapping(
            value = "/me/{id}/cv",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasRole('TRABAJADOR')")
    @Operation(
            operationId = "replaceMyApplicationCv",
            summary = "Reemplazar el CV de una postulación propia",
            security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<ApplicationResponse> replaceMyApplicationCv(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable Long id,
            @Parameter(
                    description = "Nuevo CV en formato PDF",
                    schema = @Schema(type = "string", format = "binary"))
            @RequestPart("cv") MultipartFile cvFile) {

        Application application =
                applicationService.replaceMyApplicationCv(
                        userDetails.getUsername(),
                        id,
                        cvFile);

        return ResponseEntity.ok(toResponse(application));
    }

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(
            operationId = "listApplications",
            summary = "Listar postulaciones",
            security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<List<ApplicationResponse>>
            listApplications() {

        List<ApplicationResponse> applications =
                applicationService.listApplications()
                        .stream()
                        .map(this::toResponse)
                        .toList();

        return ResponseEntity.ok(applications);
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(
            operationId = "findApplicationById",
            summary = "Consultar una postulación",
            security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<ApplicationResponse> findById(
            @PathVariable Long id) {

        Application application =
                applicationService.findById(id);

        return ResponseEntity.ok(
                toResponse(application));
    }

    @GetMapping("/worker/{workerId}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(
            operationId = "listApplicationsByWorker",
            summary = "Listar postulaciones de un trabajador",
            security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<List<ApplicationResponse>>
            listByWorker(
                    @PathVariable Long workerId) {

        List<ApplicationResponse> applications =
                applicationService.listByWorker(workerId)
                        .stream()
                        .map(this::toResponse)
                        .toList();

        return ResponseEntity.ok(applications);
    }

    @GetMapping("/job-offer/{jobOfferId}")
    @PreAuthorize("hasAnyRole('EMPLEADOR', 'ADMIN')")
    @Operation(
            operationId = "listApplicationsByJobOffer",
            summary = "Listar postulaciones de una oferta",
            security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<List<ApplicationResponse>>
            listByJobOffer(
                    @AuthenticationPrincipal UserDetails userDetails,
                    @PathVariable Long jobOfferId) {

        List<ApplicationResponse> applications =
                applicationService.listByAuthorizedJobOffer(
                        userDetails.getUsername(),
                        jobOfferId)
                        .stream()
                        .map(this::toResponse)
                        .toList();

        return ResponseEntity.ok(applications);
    }

    @GetMapping("/status/{status}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(
            operationId = "listApplicationsByStatus",
            summary = "Listar postulaciones por estado",
            security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<List<ApplicationResponse>>
            listByStatus(
                    @PathVariable String status) {

        List<ApplicationResponse> applications =
                applicationService.listByStatus(status)
                        .stream()
                        .map(this::toResponse)
                        .toList();

        return ResponseEntity.ok(applications);
    }

    @PutMapping("/{id}/status")
    @PreAuthorize("hasRole('EMPLEADOR')")
    @Operation(
            operationId = "updateApplicationStatus",
            summary = "Actualizar el estado de una postulación",
            security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<ApplicationResponse> updateStatus(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable Long id,
            @Valid @RequestBody ApplicationStatusRequest request) {

        Application application =
                applicationService.updateStatus(
                        userDetails.getUsername(),
                        id,
                        request.getStatus());

        return ResponseEntity.ok(
                toResponse(application));
    }

    @GetMapping("/{id}/cv")
    @PreAuthorize("hasAnyRole('TRABAJADOR', 'EMPLEADOR')")
    @Operation(
            operationId = "downloadApplicationCv",
            summary = "Descargar el CV de una postulación autorizada",
            security = @SecurityRequirement(name = "bearerAuth"),
            responses = {
                @ApiResponse(
                        responseCode = "200",
                        description = "Documento PDF",
                        content = @Content(
                                mediaType = MediaType.APPLICATION_PDF_VALUE,
                                schema = @Schema(
                                        type = "string",
                                        format = "binary")))
            })
    public ResponseEntity<byte[]> downloadCv(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable Long id) {

        ApplicationCvDownload cv =
                applicationService.downloadCv(
                        userDetails.getUsername(),
                        id);
        HttpHeaders headers = new HttpHeaders();
        headers.setContentDisposition(
                ContentDisposition.attachment()
                        .filename(cv.filename(), StandardCharsets.UTF_8)
                        .build());
        headers.setCacheControl(CacheControl.noStore());
        headers.set("X-Content-Type-Options", "nosniff");

        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .contentLength(cv.sizeBytes())
                .headers(headers)
                .body(cv.content());
    }

    private ApplicationResponse toResponse(
            Application application) {

        return ApplicationResponse.builder()
                .id(application.getId())
                .workerId(
                        application.getWorker().getId())
                .workerFirstName(
                        application.getWorker()
                                .getUser()
                                .getName())
                .workerLastName(
                        application.getWorker()
                                .getUser()
                                .getLastName())
                .occupation(
                        application.getWorker()
                                .getOccupation())
                .jobOfferId(
                        application.getJobOffer().getId())
                .jobTitle(
                        application.getJobOffer().getTitle())
                .companyName(
                        application.getJobOffer()
                                .getEmployer()
                                .getCompanyName())
                .employmentType(
                        application.getJobOffer().getEmploymentType())
                .skillsSnapshot(application.getSkillsSnapshot())
                .experienceSnapshot(application.getExperienceSnapshot())
                .availabilitySnapshot(
                        application.getAvailabilitySnapshot())
                .cvAvailable(application.getCvDocument() != null)
                .cvFileName(application.getCvDocument() == null
                        ? null
                        : application.getCvDocument()
                                .getOriginalFilename())
                .message(application.getMessage())
                .status(application.getStatus())
                .applicationDate(
                        application.getApplicationDate())
                .build();
    }
}