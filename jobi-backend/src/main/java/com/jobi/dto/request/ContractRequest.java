package com.jobi.dto.request;

import java.math.BigDecimal;
import java.time.LocalDate;

import com.jobi.validation.ValidationPatterns;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@io.swagger.v3.oas.annotations.media.Schema(
        description = "Condiciones para crear un contrato a partir de una postulación.")
public class ContractRequest {

    @NotNull(message = "El ID de la postulación es obligatorio")
    @Positive(message = "El ID de la postulación no es válido")
    private Long applicationId;

    @NotNull(message = "La fecha de inicio es obligatoria")
    private LocalDate startDate;

    private LocalDate endDate;

    @NotNull(message = "El salario es obligatorio")
    @DecimalMin(
        value = "0.0",
        inclusive = false,
        message = "El salario debe ser mayor que cero"
    )
    @Digits(
        integer = 8,
        fraction = 2,
        message = "El salario admite hasta 8 enteros y 2 decimales"
    )
    private BigDecimal salary;

    @Size(
        max = 5000,
        message = "Las condiciones no pueden superar los 5000 caracteres"
    )
    @Pattern(regexp = ValidationPatterns.NO_EDGE_WHITESPACE, message = "No se permiten espacios al inicio ni al final")
    private String conditions;
}