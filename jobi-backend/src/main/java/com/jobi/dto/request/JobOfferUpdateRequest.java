package com.jobi.dto.request;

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
@io.swagger.v3.oas.annotations.media.Schema(
        description = "Datos para editar una oferta laboral.")
public class JobOfferUpdateRequest extends BaseJobOfferRequest {

    @NotBlank(message = "La modalidad es obligatoria")
    @Size(max = 30)
    private String modality;

    @Size(max = 100)
    private String availability;

    @Size(max = 30)
    private String salaryType;
}