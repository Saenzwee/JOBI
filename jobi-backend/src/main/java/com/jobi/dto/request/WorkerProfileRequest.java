package com.jobi.dto.request;

import com.jobi.validation.ValidationPatterns;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.NotBlank;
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
        description = "Datos para crear o actualizar un perfil de trabajador.")
public class WorkerProfileRequest {

    @NotBlank(message = "La ocupación es obligatoria")
    @Size(
            max = 100,
            message = "La ocupación no debe superar los 100 caracteres"
    )
    @Pattern(regexp = ValidationPatterns.NO_EDGE_WHITESPACE, message = "No se permiten espacios al inicio ni al final")
    @Pattern(regexp = ValidationPatterns.CONTAINS_LETTER, message = "Debe contener al menos una letra")
    private String occupation;

    @Size(
            max = 2000,
            message = "La descripción no debe superar los 2000 caracteres"
    )
    @Pattern(regexp = ValidationPatterns.NO_EDGE_WHITESPACE, message = "No se permiten espacios al inicio ni al final")
    private String description;

    @Size(
            max = 1000,
            message = "Las habilidades no deben superar los 1000 caracteres"
    )
    @Pattern(regexp = ValidationPatterns.NO_EDGE_WHITESPACE, message = "No se permiten espacios al inicio ni al final")
    private String skills;

    @Size(
            max = 2000,
            message = "La experiencia no debe superar los 2000 caracteres"
    )
    @Pattern(regexp = ValidationPatterns.NO_EDGE_WHITESPACE, message = "No se permiten espacios al inicio ni al final")
    private String experience;

    @Size(
            max = 2000,
            message = "La experiencia práctica no debe superar los 2000 caracteres"
    )
    @Pattern(regexp = ValidationPatterns.NO_EDGE_WHITESPACE, message = "No se permiten espacios al inicio ni al final")
    private String practicalExperience;

    @Size(
            max = 100,
            message = "La ubicación no debe superar los 100 caracteres"
    )
    @Pattern(regexp = ValidationPatterns.NO_EDGE_WHITESPACE, message = "No se permiten espacios al inicio ni al final")
    private String location;

    @Size(
            max = 100,
            message = "La disponibilidad no debe superar los 100 caracteres"
    )
    @Pattern(regexp = ValidationPatterns.NO_EDGE_WHITESPACE, message = "No se permiten espacios al inicio ni al final")
    private String availability;

}