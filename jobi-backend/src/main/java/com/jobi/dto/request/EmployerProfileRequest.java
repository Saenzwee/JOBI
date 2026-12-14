
package com.jobi.dto.request;

import jakarta.validation.constraints.NotBlank;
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
        description = "Datos para crear o actualizar un perfil de empleador.")
public class EmployerProfileRequest {

    private Long userId;

    @NotBlank(message = "El tipo de empleador es obligatorio")
    @Size(max = 30)
    private String employerType;

    @Size(max = 150)
    private String companyName;

    @Size(max = 20)
    private String ruc;

    private String description;

    @Size(max = 150)
    private String address;

    @Size(max = 100)
    private String location;
}
