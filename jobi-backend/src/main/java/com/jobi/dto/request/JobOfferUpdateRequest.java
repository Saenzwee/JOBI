package com.jobi.dto.request;

import com.jobi.validation.ValidationPatterns;
import jakarta.validation.constraints.Pattern;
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
    @Pattern(regexp = ValidationPatterns.NO_EDGE_WHITESPACE, message = "No se permiten espacios al inicio ni al final")
    @Pattern(regexp = ValidationPatterns.CONTAINS_LETTER, message = "Debe contener al menos una letra")
    private String modality;

    @Size(max = 100)
    @Pattern(regexp = ValidationPatterns.NO_EDGE_WHITESPACE, message = "No se permiten espacios al inicio ni al final")
    private String availability;

    @Size(max = 30)
    @Pattern(regexp = ValidationPatterns.NO_EDGE_WHITESPACE, message = "No se permiten espacios al inicio ni al final")
    private String salaryType;
}