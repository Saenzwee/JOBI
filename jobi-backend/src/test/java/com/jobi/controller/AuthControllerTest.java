
package com.jobi.controller;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import java.time.LocalDateTime;
import java.util.Set;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.authentication.LockedException;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.web.server.ResponseStatusException;

import com.jobi.business.AuthBusiness;
import com.jobi.dto.request.LoginRequest;
import com.jobi.dto.request.UserRequest;
import com.jobi.dto.response.LoginResponse;
import com.jobi.dto.response.UserResponse;
import com.jobi.entity.Role;
import com.jobi.entity.User;
import com.jobi.service.AuthService;
import com.jobi.service.UserService;

class AuthControllerTest {

    private AuthBusiness authBusiness;
    private AuthService authService;
    private UserService userService;
    private AuthController controller;

    @BeforeEach
    void setUp() {
        authBusiness = mock(AuthBusiness.class);
        authService = new AuthService(authBusiness);
        userService = mock(UserService.class);

        controller = new AuthController(
                authService,
                userService
        );
    }

    private LoginRequest createLoginRequest() {
        return new LoginRequest(
                "usuario@jobi.com",
                "Password123"
        );
    }

    private LoginResponse createLoginResponse() {
        return LoginResponse.builder()
                .token("token-jwt-de-prueba")
                .tokenType("Bearer")
                .userId(1L)
                .firstName("Carlos")
                .lastName("Quispe")
                .email("usuario@jobi.com")
                .roles(Set.of("TRABAJADOR"))
                .build();
    }

    private UserRequest createUserRequest(String accountType) {
        return UserRequest.builder()
                .firstName("Carlos")
                .lastName("Quispe")
                .email("usuario@jobi.com")
                .password("Password123")
                .phone("987654321")
                .accountType(accountType)
                .build();
    }

    private User createUser(String roleName) {

        Role role = mock(Role.class);
        when(role.getName()).thenReturn(roleName);

        return User.builder()
                .id(1L)
                .name("Carlos")
                .lastName("Quispe")
                .email("usuario@jobi.com")
                .passwordHash("hash-de-prueba")
                .phone("987654321")
                .active(true)
                .registeredAt(
                        LocalDateTime.of(2026, 12, 14, 9, 0)
                )
                .roles(Set.of(role))
                .build();
    }

    @Test
    void shouldLoginSuccessfully() {

        LoginRequest request = createLoginRequest();
        LoginResponse expected = createLoginResponse();

        when(authBusiness.login(request))
                .thenReturn(expected);

        ResponseEntity<LoginResponse> response =
                controller.login(request);

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertNotNull(response.getBody());
        assertSame(expected, response.getBody());

        assertEquals(
                "token-jwt-de-prueba",
                response.getBody().getToken()
        );

        assertEquals(
                "Bearer",
                response.getBody().getTokenType()
        );

        assertEquals(1L, response.getBody().getUserId());

        assertEquals(
                Set.of("TRABAJADOR"),
                response.getBody().getRoles()
        );

        verify(authBusiness).login(request);
    }

    @Test
    void shouldRejectInvalidCredentials() {

        LoginRequest request = createLoginRequest();

        when(authBusiness.login(request))
                .thenThrow(new BadCredentialsException(
                        "Credenciales incorrectas"
                ));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> controller.login(request)
        );

        assertEquals(
                HttpStatus.UNAUTHORIZED,
                exception.getStatusCode()
        );

        assertEquals(
                "Credenciales incorrectas o cuenta no disponible",
                exception.getReason()
        );

        verify(authBusiness).login(request);
    }

    @Test
    void shouldRejectDisabledAccount() {

        LoginRequest request = createLoginRequest();

        when(authBusiness.login(request))
                .thenThrow(new DisabledException(
                        "Cuenta deshabilitada"
                ));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> controller.login(request)
        );

        assertEquals(
                HttpStatus.UNAUTHORIZED,
                exception.getStatusCode()
        );
    }

    @Test
    void shouldRejectLockedAccount() {

        LoginRequest request = createLoginRequest();

        when(authBusiness.login(request))
                .thenThrow(new LockedException(
                        "Cuenta bloqueada"
                ));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> controller.login(request)
        );

        assertEquals(
                HttpStatus.UNAUTHORIZED,
                exception.getStatusCode()
        );
    }

    @Test
    void shouldRejectUnknownUser() {

        LoginRequest request = createLoginRequest();

        when(authBusiness.login(request))
                .thenThrow(new UsernameNotFoundException(
                        "Usuario inexistente"
                ));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> controller.login(request)
        );

        assertEquals(
                HttpStatus.UNAUTHORIZED,
                exception.getStatusCode()
        );
    }

    @Test
    void shouldRegisterWorkerSuccessfully() {

        UserRequest request =
                createUserRequest("TRABAJADOR");

        User user = createUser("TRABAJADOR");

        when(userService.registerUser(request))
                .thenReturn(user);

        ResponseEntity<UserResponse> response =
                controller.register(request);

        assertEquals(
                HttpStatus.CREATED,
                response.getStatusCode()
        );

        assertNotNull(response.getBody());

        assertEquals(
                Set.of("TRABAJADOR"),
                response.getBody().getRoles()
        );

        verify(userService).registerUser(request);
    }

    @Test
    void shouldRegisterEmployerSuccessfully() {

        UserRequest request =
                createUserRequest("EMPLEADOR");

        User user = createUser("EMPLEADOR");

        when(userService.registerUser(request))
                .thenReturn(user);

        ResponseEntity<UserResponse> response =
                controller.register(request);

        assertEquals(
                HttpStatus.CREATED,
                response.getStatusCode()
        );

        assertNotNull(response.getBody());

        assertEquals(
                Set.of("EMPLEADOR"),
                response.getBody().getRoles()
        );

        verify(userService).registerUser(request);
    }

    @Test
    void shouldMapAllUserResponseFields() {

        UserRequest request =
                createUserRequest("TRABAJADOR");

        User user = createUser("TRABAJADOR");

        when(userService.registerUser(request))
                .thenReturn(user);

        UserResponse response =
                controller.register(request).getBody();

        assertNotNull(response);

        assertAll(
                () -> assertEquals(1L, response.getId()),
                () -> assertEquals(
                        "Carlos",
                        response.getFirstName()
                ),
                () -> assertEquals(
                        "Quispe",
                        response.getLastName()
                ),
                () -> assertEquals(
                        "usuario@jobi.com",
                        response.getEmail()
                ),
                () -> assertEquals(
                        "987654321",
                        response.getPhone()
                ),
                () -> assertTrue(response.getActive()),
                () -> assertEquals(
                        user.getRegisteredAt(),
                        response.getRegisteredAt()
                ),
                () -> assertEquals(
                        Set.of("TRABAJADOR"),
                        response.getRoles()
                )
        );
    }

    @Test
    void shouldPropagateDuplicateEmailException() {

        UserRequest request =
                createUserRequest("TRABAJADOR");

        when(userService.registerUser(request))
                .thenThrow(new IllegalArgumentException(
                        "El correo electrónico ya se encuentra registrado"
                ));

        IllegalArgumentException exception = assertThrows(
                IllegalArgumentException.class,
                () -> controller.register(request)
        );

        assertEquals(
                "El correo electrónico ya se encuentra registrado",
                exception.getMessage()
        );

        verify(userService).registerUser(request);
    }

    @Test
    void shouldPropagateInvalidAccountTypeException() {

        UserRequest request =
                createUserRequest("ADMINISTRADOR");

        when(userService.registerUser(request))
                .thenThrow(new IllegalArgumentException(
                        "El tipo de cuenta debe ser TRABAJADOR o EMPLEADOR"
                ));

        IllegalArgumentException exception = assertThrows(
                IllegalArgumentException.class,
                () -> controller.register(request)
        );

        assertEquals(
                "El tipo de cuenta debe ser TRABAJADOR o EMPLEADOR",
                exception.getMessage()
        );
    }

    @Test
    void shouldDelegateLoginToAuthBusiness() {

        LoginRequest request = createLoginRequest();
        LoginResponse expected = createLoginResponse();

        when(authBusiness.login(request))
                .thenReturn(expected);

        LoginResponse result = authService.login(request);

        assertSame(expected, result);

        verify(authBusiness, times(1)).login(request);
    }

    @Test
    void shouldPropagateAuthenticationServiceException() {

        LoginRequest request = createLoginRequest();

        BadCredentialsException expected =
                new BadCredentialsException(
                        "Credenciales incorrectas"
                );

        when(authBusiness.login(request))
                .thenThrow(expected);

        BadCredentialsException result = assertThrows(
                BadCredentialsException.class,
                () -> authService.login(request)
        );

        assertSame(expected, result);

        verify(authBusiness).login(request);
    }
}
