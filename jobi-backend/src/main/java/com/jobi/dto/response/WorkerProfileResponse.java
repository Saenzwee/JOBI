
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
        description = "Perfil del trabajador devuelto por la API.")
public class WorkerProfileResponse {

    private Long id;
    private Long userId;
    private String occupation;
    private String description;
    private String skills;
    private String experience;
    private String practicalExperience;
    private String location;
    private String availability;
    private LocalDateTime updatedAt;
}
