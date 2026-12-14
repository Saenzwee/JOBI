package com.jobi.dto.request;

import com.jobi.entity.EmploymentType;

import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@io.swagger.v3.oas.annotations.media.Schema(
        description = "Nuevo tipo de empleo de una oferta.")
public class JobOfferEmploymentTypeRequest {

    @NotNull(message = "El tipo de empleo es obligatorio")
    private EmploymentType employmentType;
}
