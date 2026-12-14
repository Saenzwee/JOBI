package com.jobi.dto.response;

import java.time.LocalDateTime;

import io.swagger.v3.oas.annotations.media.Schema;

@Schema(description = "Detalle de un error generado por la API.")
public record ApiErrorResponse(
        @Schema(description = "Fecha y hora del error")
        LocalDateTime timestamp,
        @Schema(description = "Código HTTP")
        int status,
        @Schema(description = "Descripción breve del error")
        String error,
        @Schema(description = "Detalle del error")
        String message) {
}
