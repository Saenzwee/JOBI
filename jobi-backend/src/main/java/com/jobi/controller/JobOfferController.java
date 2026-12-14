
package com.jobi.controller;

import java.util.List;

import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PutMapping;

import com.jobi.dto.request.JobOfferStatusRequest;
import com.jobi.dto.request.JobOfferUpdateRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.jobi.dto.request.JobOfferRequest;
import com.jobi.dto.request.JobOfferSearchRequest;
import com.jobi.dto.request.JobOfferEmploymentTypeRequest;
import com.jobi.dto.response.JobOfferResponse;
import com.jobi.entity.EmploymentType;
import com.jobi.entity.JobOffer;
import com.jobi.service.JobOfferService;

import org.springdoc.core.annotations.ParameterObject;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/job-offers")
@RequiredArgsConstructor
@Tag(name = "Job Offers")
public class JobOfferController {

    private final JobOfferService jobOfferService;

    @PostMapping
    @PreAuthorize("hasRole('EMPLEADOR')")
    @Operation(
            operationId = "createJobOffer",
            summary = "Publicar una oferta laboral",
            security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<JobOfferResponse> createJobOffer(
            @AuthenticationPrincipal UserDetails userDetails,
            @Valid @RequestBody JobOfferRequest request) {

        JobOffer jobOffer = jobOfferService.createJobOffer(
                userDetails.getUsername(),
                request);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(toResponse(jobOffer));
    }

    @PatchMapping("/{id}/employment-type")
    @PreAuthorize("hasRole('EMPLEADOR')")
    @Operation(
            operationId = "updateJobOfferEmploymentType",
            summary = "Actualizar el tipo de empleo",
            security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<JobOfferResponse> updateEmploymentType(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable Long id,
            @Valid @RequestBody JobOfferEmploymentTypeRequest request) {

        JobOffer jobOffer = jobOfferService.updateEmploymentType(
                userDetails.getUsername(),
                id,
                request.getEmploymentType());

        return ResponseEntity.ok(toResponse(jobOffer));
    }
    @PutMapping("/{id}")
    @PreAuthorize("hasRole('EMPLEADOR')")
    @Operation(
            operationId = "updateJobOffer",
            summary = "Editar una oferta laboral",
            security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<JobOfferResponse> updateJobOffer(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable Long id,
            @Valid @RequestBody JobOfferUpdateRequest request) {

        JobOffer jobOffer = jobOfferService.updateJobOffer(
                userDetails.getUsername(),
                id,
                request);

        return ResponseEntity.ok(toResponse(jobOffer));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasRole('EMPLEADOR')")
    @Operation(
            operationId = "updateJobOfferStatus",
            summary = "Pausar, cerrar o reabrir una oferta laboral",
            security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<JobOfferResponse> updateStatus(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable Long id,
            @Valid @RequestBody JobOfferStatusRequest request) {

        JobOffer jobOffer = jobOfferService.updateStatus(
                userDetails.getUsername(),
                id,
                request.getStatus());

        return ResponseEntity.ok(toResponse(jobOffer));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('EMPLEADOR')")
    @Operation(
            operationId = "deleteJobOffer",
            summary = "Eliminar una oferta laboral sin postulaciones",
            security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<Void> deleteJobOffer(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable Long id) {

        jobOfferService.deleteJobOffer(userDetails.getUsername(), id);

        return ResponseEntity.noContent().build();
    }

    @GetMapping
    @Operation(operationId = "listJobOffers", summary = "Listar ofertas laborales")
    public ResponseEntity<List<JobOfferResponse>> listJobOffers() {

        List<JobOfferResponse> jobOffers = jobOfferService
                .listJobOffers()
                .stream()
                .map(this::toResponse)
                .toList();

        return ResponseEntity.ok(jobOffers);
    }

    @GetMapping("/active")
    @Operation(
            operationId = "listActiveJobOffers",
            summary = "Listar ofertas laborales activas")
    public ResponseEntity<List<JobOfferResponse>> listActiveJobOffers() {

        List<JobOfferResponse> jobOffers = jobOfferService
                .listActiveJobOffers()
                .stream()
                .map(this::toResponse)
                .toList();

        return ResponseEntity.ok(jobOffers);
    }

    @GetMapping("/search")
    @Operation(
            operationId = "searchActiveJobOffers",
            summary = "Buscar ofertas activas",
            description = "Combina filtros opcionales. La palabra clave busca en título o descripción; los filtros restantes se aplican conjuntamente.")
    public ResponseEntity<List<JobOfferResponse>> searchJobOffers(
            @ParameterObject @Valid @ModelAttribute
                    JobOfferSearchRequest request) {

        List<JobOfferResponse> jobOffers = jobOfferService
                .searchActiveJobOffers(request)
                .stream()
                .map(this::toResponse)
                .toList();

        return ResponseEntity.ok(jobOffers);
    }

    @GetMapping("/{id}")
    @Operation(
            operationId = "findJobOfferById",
            summary = "Consultar una oferta laboral")
    public ResponseEntity<JobOfferResponse> findById(
            @PathVariable Long id) {

        JobOffer jobOffer = jobOfferService.findById(id);

        return ResponseEntity.ok(toResponse(jobOffer));
    }

    @GetMapping("/category/{category}")
    @Operation(
            operationId = "findJobOffersByCategory",
            summary = "Consultar ofertas por categoría")
    public ResponseEntity<List<JobOfferResponse>> findByCategory(
            @PathVariable String category) {

        List<JobOfferResponse> jobOffers = jobOfferService
                .findByCategory(category)
                .stream()
                .map(this::toResponse)
                .toList();

        return ResponseEntity.ok(jobOffers);
    }

    @GetMapping("/location/{location}")
    @Operation(
            operationId = "findJobOffersByLocation",
            summary = "Consultar ofertas por ubicación")
    public ResponseEntity<List<JobOfferResponse>> findByLocation(
            @PathVariable String location) {

        List<JobOfferResponse> jobOffers = jobOfferService
                .findByLocation(location)
                .stream()
                .map(this::toResponse)
                .toList();

        return ResponseEntity.ok(jobOffers);
    }

    @GetMapping("/employer/{employerId}")
    @Operation(
            operationId = "listJobOffersByEmployer",
            summary = "Consultar ofertas de un empleador")
    public ResponseEntity<List<JobOfferResponse>> listByEmployer(
            @PathVariable Long employerId) {

        List<JobOfferResponse> jobOffers = jobOfferService
                .listByEmployer(employerId)
                .stream()
                .map(this::toResponse)
                .toList();

        return ResponseEntity.ok(jobOffers);
    }

    private JobOfferResponse toResponse(JobOffer jobOffer) {

        return JobOfferResponse.builder()
                .id(jobOffer.getId())
                .employerId(jobOffer.getEmployer().getId())
                .companyName(jobOffer.getEmployer().getCompanyName())
                .title(jobOffer.getTitle())
                .description(jobOffer.getDescription())
                .category(jobOffer.getCategory())
                .location(jobOffer.getLocation())
                .modality(jobOffer.getModality())
                .employmentType(jobOffer.getEmploymentType())
                .availability(jobOffer.getAvailability())
                .salary(jobOffer.getSalary())
                .salaryType(jobOffer.getSalaryType())
                .publishedAt(jobOffer.getPublishedAt())
                .deadline(jobOffer.getDeadline())
                .status(jobOffer.getStatus())
                .build();
    }
}
