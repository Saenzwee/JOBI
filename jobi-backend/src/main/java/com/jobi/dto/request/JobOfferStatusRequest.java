package com.jobi.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@io.swagger.v3.oas.annotations.media.Schema(
        description = "Nuevo estado de una oferta laboral.")
public class JobOfferStatusRequest {

    @NotBlank(message = "El estado es obligatorio")
    @Pattern(
            regexp = "ACTIVA|PAUSADA|CERRADA",
            message = "El estado debe ser ACTIVA, PAUSADA o CERRADA")
    private String status;
}