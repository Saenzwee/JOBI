
package com.jobi.dto.request;

import com.jobi.validation.ValidationPatterns;
import com.jobi.validation.PasswordMaxBytes;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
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
        description = "Datos de registro de una cuenta JOBI.")
public class UserRequest {

    @NotBlank(message = "El nombre es obligatorio")
    @Size(max = 100)
    @Pattern(regexp = ValidationPatterns.PERSON_NAME, message = "El nombre debe contener letras y separadores válidos")
    private String firstName;

    @NotBlank(message = "El apellido es obligatorio")
    @Size(max = 100)
    @Pattern(regexp = ValidationPatterns.PERSON_NAME, message = "El apellido debe contener letras y separadores válidos")
    private String lastName;

    @NotBlank(message = "El correo electrónico es obligatorio")
    @Email(message = "El correo electrónico no tiene un formato válido")
    @Size(max = 150, message = "El correo no puede superar 150 caracteres")
    @Pattern(regexp = ValidationPatterns.NO_EDGE_WHITESPACE, message = "No se permiten espacios al inicio ni al final")
    private String email;

    @NotBlank(message = "La contraseña es obligatoria")
    @Size(min = 8, message = "La contraseña debe tener al menos 8 caracteres")
    @Pattern(regexp = ValidationPatterns.NON_BLANK_PASSWORD, message = "La contraseña no puede contener solo espacios")
    @PasswordMaxBytes
    private String password;

    @Size(max = 20, message = "El teléfono no puede superar 20 caracteres")
    @Pattern(regexp = ValidationPatterns.OPTIONAL_PHONE, message = "El teléfono debe contener entre 7 y 15 dígitos con formato válido")
    private String phone;

    @NotBlank(message = "El tipo de cuenta es obligatorio")
    @Pattern(
        regexp = "TRABAJADOR|EMPLEADOR",
        message = "El tipo de cuenta debe ser TRABAJADOR o EMPLEADOR"
    )
    private String accountType;
}
