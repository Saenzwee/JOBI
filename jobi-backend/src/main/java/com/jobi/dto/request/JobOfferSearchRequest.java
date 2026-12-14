package com.jobi.dto.request;

import java.math.BigDecimal;

import com.jobi.entity.EmploymentType;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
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
        description = "Filtros opcionales para buscar ofertas activas.")
public class JobOfferSearchRequest {

    @Size(max = 150, message = "La palabra clave no puede superar 150 caracteres")
    private String keyword;

    @Size(max = 100, message = "La categoría no puede superar 100 caracteres")
    private String category;

    @Size(max = 100, message = "La ubicación no puede superar 100 caracteres")
    private String location;

    @Size(max = 30, message = "La modalidad no puede superar 30 caracteres")
    private String modality;

    private EmploymentType employmentType;

    @DecimalMin(value = "0.00", message = "El salario mínimo no puede ser negativo")
    @Digits(integer = 8, fraction = 2,
            message = "El salario mínimo debe tener hasta 8 enteros y 2 decimales")
    private BigDecimal minSalary;

    @DecimalMin(value = "0.00", message = "El salario máximo no puede ser negativo")
    @Digits(integer = 8, fraction = 2,
            message = "El salario máximo debe tener hasta 8 enteros y 2 decimales")
    private BigDecimal maxSalary;

    @Size(max = 100,
            message = "La disponibilidad no puede superar 100 caracteres")
    private String availability;

    @Size(max = 30,
            message = "El tipo de remuneración no puede superar 30 caracteres")
    private String salaryType;

    private Boolean unclassified;

    @AssertTrue(message = "El salario mínimo no puede superar el salario máximo")
    public boolean isSalaryRangeValid() {
        return minSalary == null
                || maxSalary == null
                || minSalary.compareTo(maxSalary) <= 0;
    }

    @AssertTrue(
            message = "Selecciona un tipo de empleo o filtra ofertas sin clasificar, no ambos")
    public boolean isEmploymentTypeFilterValid() {
        return !Boolean.TRUE.equals(unclassified) || employmentType == null;
    }
}
