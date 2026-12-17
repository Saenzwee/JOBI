package com.jobi.validation;

import java.lang.annotation.Documented;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

import jakarta.validation.Constraint;
import jakarta.validation.Payload;

/** Evita superar el límite en bytes UTF-8 de BCrypt. */
@Documented
@Constraint(validatedBy = PasswordMaxBytesValidator.class)
@Target({ElementType.FIELD, ElementType.METHOD, ElementType.PARAMETER,
        ElementType.ANNOTATION_TYPE})
@Retention(RetentionPolicy.RUNTIME)
public @interface PasswordMaxBytes {

    String message() default "La contraseña no puede superar los 72 bytes UTF-8";

    Class<?>[] groups() default {};

    Class<? extends Payload>[] payload() default {};
}
