package com.jobi.dto.response;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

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
        description = "Contrato devuelto por la API.")
public class ContractResponse {

    private Long id;

    private Long applicationId;

    private Long workerId;
    private String workerFirstName;
    private String workerLastName;

    private Long jobOfferId;
    private String jobTitle;
    private String companyName;

    private LocalDate startDate;
    private LocalDate endDate;

    private BigDecimal salary;

    private String conditions;

    private String status;

    private LocalDateTime createdAt;
}