
package com.jobi.controller;

import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.jobi.dto.request.UserRequest;
import com.jobi.dto.response.UserResponse;
import com.jobi.entity.User;
import com.jobi.service.UserService;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
@Tag(name = "Users")
public class UserController {

    private final UserService userService;

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(
            operationId = "listUsers",
            summary = "Listar usuarios",
            security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<List<UserResponse>> listUsers() {

        List<UserResponse> users = userService.listUsers()
                .stream()
                .map(this::toResponse)
                .toList();

        return ResponseEntity.ok(users);
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(
            operationId = "findUserById",
            summary = "Consultar un usuario",
            security = @SecurityRequirement(name = "bearerAuth"))
    public ResponseEntity<UserResponse> findById(
            @PathVariable Long id) {

        User user = userService.findById(id);

        return ResponseEntity.ok(toResponse(user));
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    @ResponseStatus(HttpStatus.CREATED)
    @Operation(
            operationId = "registerUser",
            summary = "Registrar un usuario",
            security = @SecurityRequirement(name = "bearerAuth"))
    public UserResponse registerUser(
            @Valid @RequestBody UserRequest request) {

        User user = userService.registerUser(request);

        return toResponse(user);
    }

    @GetMapping("/me")
    @Operation(
            operationId = "getCurrentUser",
            summary = "Consultar la cuenta autenticada",
            security = @SecurityRequirement(name = "bearerAuth"))
    public UserResponse getCurrentUser(
            @AuthenticationPrincipal UserDetails userDetails) {

        User user = userService.findByEmail(
                userDetails.getUsername());

        return toResponse(user);
    }

    private UserResponse toResponse(User user) {

        Set<String> roles = user.getRoles()
                .stream()
                .map(role -> role.getName())
                .collect(Collectors.toSet());

        return UserResponse.builder()
                .id(user.getId())
                .firstName(user.getName())
                .lastName(user.getLastName())
                .email(user.getEmail())
                .phone(user.getPhone())
                .active(user.getActive())
                .registeredAt(user.getRegisteredAt())
                .roles(roles)
                .build();
    }
}
