package com.jobi.dto.request;

import java.math.BigDecimal;
import java.time.LocalDate;

import com.jobi.validation.ValidationPatterns;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;
import lombok.experimental.SuperBuilder;

@Getter
@Setter
@NoArgsConstructor
@SuperBuilder
public abstract class BaseJobOfferRequest {

    @NotBlank(message = "El título es obligatorio")
    @Size(max = 150, message = "El título no puede superar 150 caracteres")
    @Pattern(regexp = ValidationPatterns.NO_EDGE_WHITESPACE, message = "No se permiten espacios al inicio ni al final")
    @Pattern(regexp = ValidationPatterns.CONTAINS_LETTER, message = "Debe contener al menos una letra")
    private String title;

    @NotBlank(message = "La descripción es obligatoria")
    @Size(max = 5000, message = "La descripción no puede superar 5000 caracteres")
    @Pattern(regexp = ValidationPatterns.NO_EDGE_WHITESPACE, message = "No se permiten espacios al inicio ni al final")
    @Pattern(regexp = ValidationPatterns.CONTAINS_LETTER, message = "Debe contener al menos una letra")
    private String description;

    @NotBlank(message = "La categoría es obligatoria")
    @Size(max = 100)
    @Pattern(regexp = ValidationPatterns.NO_EDGE_WHITESPACE, message = "No se permiten espacios al inicio ni al final")
    @Pattern(regexp = ValidationPatterns.CONTAINS_LETTER, message = "Debe contener al menos una letra")
    private String category;

    @NotBlank(message = "La ubicación es obligatoria")
    @Size(max = 100)
    @Pattern(regexp = ValidationPatterns.NO_EDGE_WHITESPACE, message = "No se permiten espacios al inicio ni al final")
    @Pattern(regexp = ValidationPatterns.CONTAINS_LETTER, message = "Debe contener al menos una letra")
    private String location;

    @DecimalMin(value = "0.0", inclusive = false, message = "El salario debe ser mayor que cero")
    @Digits(integer = 8, fraction = 2, message = "El salario admite hasta 8 enteros y 2 decimales")
    private BigDecimal salary;

    private LocalDate deadline;
}