
package com.jobi.dto.request;

import com.jobi.validation.ValidationPatterns;
import jakarta.validation.constraints.Positive;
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
        description = "Datos para crear o actualizar un perfil de empleador.")
public class EmployerProfileRequest {

    @Positive(message = "El ID del usuario debe ser positivo")
    private Long userId;

    @NotBlank(message = "El tipo de empleador es obligatorio")
    @Size(max = 30)
    @Pattern(regexp = ValidationPatterns.NO_EDGE_WHITESPACE, message = "No se permiten espacios al inicio ni al final")
    @Pattern(regexp = ValidationPatterns.CONTAINS_LETTER, message = "Debe contener al menos una letra")
    private String employerType;

    @Size(max = 150)
    @Pattern(regexp = ValidationPatterns.NO_EDGE_WHITESPACE, message = "No se permiten espacios al inicio ni al final")
    private String companyName;

    @Size(max = 11)
    @Pattern(regexp = ValidationPatterns.OPTIONAL_RUC, message = "El RUC debe contener exactamente 11 dígitos")
    private String ruc;

    @Size(max = 2000, message = "La descripción no puede superar 2000 caracteres")
    @Pattern(regexp = ValidationPatterns.NO_EDGE_WHITESPACE, message = "No se permiten espacios al inicio ni al final")
    private String description;

    @Size(max = 150)
    @Pattern(regexp = ValidationPatterns.NO_EDGE_WHITESPACE, message = "No se permiten espacios al inicio ni al final")
    private String address;

    @Size(max = 100)
    @Pattern(regexp = ValidationPatterns.NO_EDGE_WHITESPACE, message = "No se permiten espacios al inicio ni al final")
    private String location;
}
