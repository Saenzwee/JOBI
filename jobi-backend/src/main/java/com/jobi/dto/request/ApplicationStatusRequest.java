package com.jobi.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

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
        description = "Estado solicitado para una postulación.")
public class ApplicationStatusRequest {

    @NotBlank(message = "El estado es obligatorio")
    @Pattern(
        regexp = "ACEPTADA|RECHAZADA",
        message = "El estado debe ser ACEPTADA o RECHAZADA"
    )
    private String status;
}