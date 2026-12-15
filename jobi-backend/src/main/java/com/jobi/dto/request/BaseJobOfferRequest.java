package com.jobi.dto.request;

import java.math.BigDecimal;
import java.time.LocalDate;

import jakarta.validation.constraints.DecimalMin;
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
public abstract class BaseJobOfferRequest {

    @NotBlank(message = "El título es obligatorio")
    @Size(max = 150)
    private String title;

    @NotBlank(message = "La descripción es obligatoria")
    private String description;

    @NotBlank(message = "La categoría es obligatoria")
    @Size(max = 100)
    private String category;

    @NotBlank(message = "La ubicación es obligatoria")
    @Size(max = 100)
    private String location;

    @DecimalMin(value = "0.0", inclusive = false)
    private BigDecimal salary;

    private LocalDate deadline;
}