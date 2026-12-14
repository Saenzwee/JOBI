
package com.jobi.dto.response;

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
        description = "Perfil de empleador devuelto por la API.")
public class EmployerProfileResponse {

    private Long id;
    private Long userId;
    private String employerType;
    private String companyName;
    private String ruc;
    private String description;
    private String address;
    private String location;
    private LocalDateTime updatedAt;
}
