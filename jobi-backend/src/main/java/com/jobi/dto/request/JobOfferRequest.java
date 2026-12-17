package com.jobi.dto.request;

import com.jobi.validation.ValidationPatterns;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

import com.jobi.entity.EmploymentType;

import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;
import lombok.experimental.SuperBuilder;

@Getter
@Setter
@NoArgsConstructor
@SuperBuilder
@io.swagger.v3.oas.annotations.media.Schema(
        description = "Datos para publicar una oferta laboral.")
public class JobOfferRequest extends BaseJobOfferRequest {

    @NotNull(message = "El ID del empleador es obligatorio")
    @Positive
    private Long employerId;

    @NotBlank(message = "La modalidad es obligatoria")
    @Size(max = 30, message = "La modalidad no puede superar 30 caracteres")
    @Pattern(regexp = ValidationPatterns.NO_EDGE_WHITESPACE, message = "No se permiten espacios al inicio ni al final")
    @Pattern(regexp = ValidationPatterns.CONTAINS_LETTER, message = "Debe contener al menos una letra")
    private String modality;

    @NotNull(message = "El tipo de empleo es obligatorio")
    private EmploymentType employmentType;

    @Size(max = 100, message = "La disponibilidad no puede superar 100 caracteres")
    @Pattern(regexp = ValidationPatterns.NO_EDGE_WHITESPACE, message = "No se permiten espacios al inicio ni al final")
    private String availability;

    @Size(max = 30, message = "El tipo de remuneración no puede superar 30 caracteres")
    @Pattern(regexp = ValidationPatterns.NO_EDGE_WHITESPACE, message = "No se permiten espacios al inicio ni al final")
    private String salaryType;
}