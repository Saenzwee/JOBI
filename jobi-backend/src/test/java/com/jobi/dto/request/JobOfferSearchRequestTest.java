package com.jobi.dto.request;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.math.BigDecimal;
import java.util.Set;
import java.util.stream.Collectors;

import org.junit.jupiter.api.Test;

import com.jobi.entity.EmploymentType;

import jakarta.validation.Validation;
import jakarta.validation.Validator;

class JobOfferSearchRequestTest {

    private final Validator validator =
            Validation.buildDefaultValidatorFactory().getValidator();

    @Test
    void acceptsOptionalAndValidSalaryBounds() {
        JobOfferSearchRequest request = JobOfferSearchRequest.builder()
                .minSalary(new BigDecimal("1000.00"))
                .maxSalary(new BigDecimal("5000.00"))
                .employmentType(EmploymentType.FORMAL)
                .build();

        assertTrue(validator.validate(request).isEmpty());
    }

    @Test
    void rejectsNegativeSalaryAndInvertedRange() {
        JobOfferSearchRequest negativeSalaryRequest =
                JobOfferSearchRequest.builder()
                .minSalary(new BigDecimal("-1.00"))
                .maxSalary(new BigDecimal("0.50"))
                .build();

        Set<String> negativeSalaryViolations =
                validator.validate(negativeSalaryRequest).stream()
                .map(violation -> violation.getMessage())
                .collect(Collectors.toSet());

        assertTrue(negativeSalaryViolations.contains(
                "El salario mínimo no puede ser negativo"));

        JobOfferSearchRequest invertedRangeRequest =
                JobOfferSearchRequest.builder()
                        .minSalary(new BigDecimal("1.00"))
                        .maxSalary(new BigDecimal("0.50"))
                        .build();

        Set<String> invertedRangeViolations =
                validator.validate(invertedRangeRequest).stream()
                        .map(violation -> violation.getMessage())
                        .collect(Collectors.toSet());
        assertFalse(invertedRangeViolations.isEmpty());
        assertTrue(invertedRangeViolations.contains(
                "El salario mínimo no puede superar el salario máximo"));
    }

    @Test
    void rejectsConflictingEmploymentTypeFilters() {
        JobOfferSearchRequest request = JobOfferSearchRequest.builder()
                .employmentType(EmploymentType.INFORMAL)
                .unclassified(true)
                .build();

        assertFalse(validator.validate(request).isEmpty());
    }
}
