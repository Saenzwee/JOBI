package com.jobi.dto.request;

import com.jobi.validation.ValidationPatterns;
import jakarta.validation.constraints.Pattern;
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
        description = "Datos para postular a una oferta laboral.")
public class ApplicationRequest {

    @NotNull(message = "El ID de la oferta laboral es obligatorio")
    @Positive(message = "El ID de la oferta laboral debe ser positivo")
    private Long jobOfferId;

    @Size(max = 2000, message = "El mensaje no puede superar los 2000 caracteres")
    @Pattern(regexp = ValidationPatterns.NO_EDGE_WHITESPACE, message = "No se permiten espacios al inicio ni al final")
    private String message;

    @Size(max = 1000, message = "Las habilidades no pueden superar los 1000 caracteres")
    @Pattern(regexp = ValidationPatterns.NO_EDGE_WHITESPACE, message = "No se permiten espacios al inicio ni al final")
    private String skills;

    @Size(max = 2000, message = "La experiencia no puede superar los 2000 caracteres")
    @Pattern(regexp = ValidationPatterns.NO_EDGE_WHITESPACE, message = "No se permiten espacios al inicio ni al final")
    private String experience;

    @Size(max = 100, message = "La disponibilidad no puede superar los 100 caracteres")
    @Pattern(regexp = ValidationPatterns.NO_EDGE_WHITESPACE, message = "No se permiten espacios al inicio ni al final")
    private String availability;
}