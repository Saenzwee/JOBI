
package com.jobi.dto.request;

import java.math.BigDecimal;
import java.time.LocalDate;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import com.jobi.entity.EmploymentType;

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
        description = "Datos para publicar una oferta laboral.")
public class JobOfferRequest {

    @NotNull(message = "El ID del empleador es obligatorio")
    @Positive
    private Long employerId;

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

    @NotBlank(message = "La modality es obligatoria")
    private String modality;

    @NotNull(message = "El tipo de empleo es obligatorio")
    private EmploymentType employmentType;
    
    private String availability;

    @DecimalMin(value = "0.0", inclusive = false)
    private BigDecimal salary;

    private String salaryType;

    private LocalDate deadline;
}
