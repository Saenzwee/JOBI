package com.jobi.dto.request;

import com.jobi.validation.ValidationPatterns;
import com.jobi.validation.PasswordMaxBytes;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@io.swagger.v3.oas.annotations.media.Schema(
        description = "Credenciales para iniciar sesión.")
public class LoginRequest {

    @NotBlank(message = "El correo electrónico es obligatorio")
    @Email(message = "El correo electrónico no tiene un formato válido")
    @Size(max = 150, message = "El correo no puede superar 150 caracteres")
    @Pattern(regexp = ValidationPatterns.NO_EDGE_WHITESPACE, message = "No se permiten espacios al inicio ni al final")
    private String email;

    @NotBlank(message = "La contraseña es obligatoria")
    @Pattern(regexp = ValidationPatterns.NON_BLANK_PASSWORD, message = "La contraseña no puede contener solo espacios")
    @PasswordMaxBytes
    private String password;
}