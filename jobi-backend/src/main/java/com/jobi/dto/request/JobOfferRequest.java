package com.jobi.dto.request;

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
    private String modality;

    @NotNull(message = "El tipo de empleo es obligatorio")
    private EmploymentType employmentType;

    private String availability;

    private String salaryType;
}