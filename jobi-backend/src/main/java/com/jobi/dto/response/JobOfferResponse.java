
package com.jobi.dto.response;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import com.jobi.entity.EmploymentType;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@io.swagger.v3.oas.annotations.media.Schema(
        description = "Oferta laboral devuelta por la API.")
public class JobOfferResponse {

    private Long id;
    private Long employerId;
    private String companyName;
    private String title;
    private String description;
    private String category;
    private String location;
    private String modality;
    private EmploymentType employmentType;
    private String availability;
    private BigDecimal salary;
    private String salaryType;
    private LocalDateTime publishedAt;
    private LocalDate deadline;
    private String status;
}
