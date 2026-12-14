
package com.jobi.dto.response;

import java.time.LocalDateTime;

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
        description = "Postulación devuelta por la API.")
public class ApplicationResponse {

    private Long id;

    private Long workerId;
    private String workerFirstName;
    private String workerLastName;
    private String occupation;

    private Long jobOfferId;
    private String jobTitle;
    private String companyName;

    private EmploymentType employmentType;
    private String skillsSnapshot;
    private String experienceSnapshot;
    private String availabilitySnapshot;
    private boolean cvAvailable;
    private String cvFileName;

    private String message;
    private String status;
    private LocalDateTime applicationDate;
}
