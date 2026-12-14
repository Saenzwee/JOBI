package com.jobi.controller;

import java.util.List;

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

import com.jobi.service.ContractService;
import com.jobi.dto.request.ContractRequest;
import com.jobi.dto.request.ContractStatusRequest;
import com.jobi.dto.response.ContractResponse;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/contratos")
@RequiredArgsConstructor
@Tag(name = "Contracts")
public class ContractController {

    private final ContractService contractService;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('EMPLEADOR')")
    @Operation(
            operationId = "createContract",
            summary = "Crear un contrato",
            security = @SecurityRequirement(name = "bearerAuth"))
    public ContractResponse createContract(
            @AuthenticationPrincipal UserDetails userDetails,
            @Valid @RequestBody ContractRequest request) {

        return contractService.createContract(
                userDetails.getUsername(),
                request);
    }

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(
            operationId = "listContracts",
            summary = "Listar contratos",
            security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<List<ContractResponse>> listContracts(
            @AuthenticationPrincipal UserDetails userDetails) {

        return ResponseEntity.ok(
                contractService.listContracts(
                        userDetails.getUsername()));
    }

    @GetMapping("/me/worker")
    @PreAuthorize("hasRole('TRABAJADOR')")
    @Operation(
            operationId = "listMyWorkerContracts",
            summary = "Listar contratos del trabajador autenticado",
            security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<List<ContractResponse>>
            listMyWorkerContracts(
                    @AuthenticationPrincipal UserDetails userDetails) {

        return ResponseEntity.ok(
                contractService.listMyWorkerContracts(
                        userDetails.getUsername()));
    }

    @GetMapping("/me/employer")
    @PreAuthorize("hasRole('EMPLEADOR')")
    @Operation(
            operationId = "listMyEmployerContracts",
            summary = "Listar contratos del empleador autenticado",
            security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<List<ContractResponse>>
            listMyEmployerContracts(
                    @AuthenticationPrincipal UserDetails userDetails) {

        return ResponseEntity.ok(
                contractService.listMyEmployerContracts(
                        userDetails.getUsername()));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('TRABAJADOR', 'EMPLEADOR', 'ADMIN')")
    @Operation(
            operationId = "findContractById",
            summary = "Consultar un contrato",
            security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<ContractResponse> findById(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable Long id) {

        return ResponseEntity.ok(
                contractService.findById(
                        userDetails.getUsername(),
                        id));
    }

    @GetMapping("/application/{applicationId}")
    @PreAuthorize("hasAnyRole('TRABAJADOR', 'EMPLEADOR', 'ADMIN')")
    @Operation(
            operationId = "findContractByApplicationId",
            summary = "Consultar el contrato de una postulación",
            security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<ContractResponse> findByApplication(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable Long applicationId) {

        return ResponseEntity.ok(
                contractService.findByApplication(
                        userDetails.getUsername(),
                        applicationId));
    }

    @PutMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('TRABAJADOR', 'EMPLEADOR', 'ADMIN')")
    @Operation(
            operationId = "updateContractStatus",
            summary = "Actualizar el estado del contrato",
            security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<ContractResponse> updateStatus(
            @AuthenticationPrincipal UserDetails userDetails,
            @PathVariable Long id,
            @Valid @RequestBody ContractStatusRequest request) {

        return ResponseEntity.ok(
                contractService.updateStatus(
                        userDetails.getUsername(),
                        id,
                        request.getStatus()));
    }
}