
package com.jobi.controller;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Set;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.userdetails.UserDetails;

import com.jobi.business.UserBusiness;
import com.jobi.dto.request.UserRequest;
import com.jobi.dto.response.UserResponse;
import com.jobi.entity.Role;
import com.jobi.entity.User;
import com.jobi.service.UserService;

class UserControllerTest {

    private UserBusiness business;
    private UserService service;
    private UserController controller;

    private User user;
    private UserRequest request;
    private Role workerRole;
    private Role employerRole;

    private static final LocalDateTime REGISTERED_AT =
            LocalDateTime.of(2026, 12, 14, 8, 0);

    @BeforeEach
    void setUp() {

        business = mock(UserBusiness.class);

        service = new UserService(business);
        controller = new UserController(service);

        workerRole = Role.builder()
                .id(1L)
                .name("TRABAJADOR")
                .description("Trabajador JOBI")
                .build();

        employerRole = Role.builder()
                .id(2L)
                .name("EMPLEADOR")
                .description("Empleador JOBI")
                .build();

        user = User.builder()
                .id(1L)
                .name("Carlos")
                .lastName("Quispe")
                .email("carlos@jobi.test")
                .passwordHash("password-cifrado")
                .phone("987654321")
                .active(true)
                .registeredAt(REGISTERED_AT)
                .roles(Set.of(workerRole))
                .build();

        request = UserRequest.builder()
                .firstName("Carlos")
                .lastName("Quispe")
                .email("carlos@jobi.test")
                .password("Clave12345")
                .phone("987654321")
                .accountType("TRABAJADOR")
                .build();
    }

    @Test
    void shouldListUsersSuccessfully() {

        when(business.listUsers())
                .thenReturn(List.of(user));

        ResponseEntity<List<UserResponse>> response =
                controller.listUsers();

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertNotNull(response.getBody());
        assertEquals(1, response.getBody().size());

        assertUserResponse(response.getBody().getFirst());

        verify(business).listUsers();
    }

    @Test
    void shouldReturnEmptyUserList() {

        when(business.listUsers())
                .thenReturn(List.of());

        ResponseEntity<List<UserResponse>> response =
                controller.listUsers();

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertNotNull(response.getBody());
        assertTrue(response.getBody().isEmpty());

        verify(business).listUsers();
    }

    @Test
    void shouldListMultipleUsers() {

        User secondUser = User.builder()
                .id(2L)
                .name("Ana")
                .lastName("Huaman")
                .email("ana@jobi.test")
                .active(true)
                .roles(Set.of(employerRole))
                .build();

        when(business.listUsers())
                .thenReturn(List.of(user, secondUser));

        ResponseEntity<List<UserResponse>> response =
                controller.listUsers();

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertNotNull(response.getBody());
        assertEquals(2, response.getBody().size());

        assertEquals(
                "Carlos",
                response.getBody().get(0).getFirstName());

        assertEquals(
                "Ana",
                response.getBody().get(1).getFirstName());

        assertEquals(
                Set.of("EMPLEADOR"),
                response.getBody().get(1).getRoles());

        verify(business).listUsers();
    }

    @Test
    void shouldFindUserById() {

        when(business.findById(1L))
                .thenReturn(user);

        ResponseEntity<UserResponse> response =
                controller.findById(1L);

        assertEquals(HttpStatus.OK, response.getStatusCode());
        assertNotNull(response.getBody());

        assertUserResponse(response.getBody());

        verify(business).findById(1L);
    }

    @Test
    void shouldPropagateUserNotFoundException() {

        when(business.findById(99L))
                .thenThrow(new RuntimeException(
                        "Usuario no encontrado"));

        RuntimeException exception = assertThrows(
                RuntimeException.class,
                () -> controller.findById(99L));

        assertEquals(
                "Usuario no encontrado",
                exception.getMessage());

        verify(business).findById(99L);
    }

    @Test
    void shouldRegisterWorkerSuccessfully() {

        when(business.registerUser(request))
                .thenReturn(user);

        UserResponse response =
                controller.registerUser(request);

        assertUserResponse(response);

        verify(business).registerUser(request);
    }

    @Test
    void shouldRegisterEmployerSuccessfully() {

        request.setAccountType("EMPLEADOR");
        user.setRoles(Set.of(employerRole));

        when(business.registerUser(request))
                .thenReturn(user);

        UserResponse response =
                controller.registerUser(request);

        assertNotNull(response);
        assertEquals(1L, response.getId());
        assertEquals(Set.of("EMPLEADOR"), response.getRoles());

        verify(business).registerUser(request);
    }

    @Test
    void shouldPropagateDuplicateEmailException() {

        when(business.registerUser(request))
                .thenThrow(new IllegalArgumentException(
                        "El correo ya se encuentra registrado"));

        IllegalArgumentException exception = assertThrows(
                IllegalArgumentException.class,
                () -> controller.registerUser(request));

        assertEquals(
                "El correo ya se encuentra registrado",
                exception.getMessage());

        verify(business).registerUser(request);
    }

    @Test
    void shouldPropagateInvalidAccountTypeException() {

        request.setAccountType("ADMIN");

        when(business.registerUser(request))
                .thenThrow(new IllegalArgumentException(
                        "Tipo de cuenta no permitido"));

        IllegalArgumentException exception = assertThrows(
                IllegalArgumentException.class,
                () -> controller.registerUser(request));

        assertEquals(
                "Tipo de cuenta no permitido",
                exception.getMessage());

        verify(business).registerUser(request);
    }

    @Test
    void shouldReturnCurrentAuthenticatedUser() {

        UserDetails principal = mock(UserDetails.class);

        when(principal.getUsername())
                .thenReturn(user.getEmail());

        when(business.findByEmail(user.getEmail()))
                .thenReturn(user);

        UserResponse response =
                controller.getCurrentUser(principal);

        assertUserResponse(response);

        verify(principal).getUsername();
        verify(business).findByEmail(user.getEmail());
    }

    @Test
    void shouldPropagateCurrentUserNotFoundException() {

        UserDetails principal = mock(UserDetails.class);

        when(principal.getUsername())
                .thenReturn("desconocido@jobi.test");

        when(business.findByEmail("desconocido@jobi.test"))
                .thenThrow(new RuntimeException(
                        "Usuario no encontrado"));

        RuntimeException exception = assertThrows(
                RuntimeException.class,
                () -> controller.getCurrentUser(principal));

        assertEquals(
                "Usuario no encontrado",
                exception.getMessage());

        verify(business).findByEmail("desconocido@jobi.test");
    }

    @Test
    void shouldMapMultipleRoles() {

        user.setRoles(Set.of(workerRole, employerRole));

        when(business.findById(1L))
                .thenReturn(user);

        ResponseEntity<UserResponse> response =
                controller.findById(1L);

        assertNotNull(response.getBody());

        assertEquals(
                Set.of("TRABAJADOR", "EMPLEADOR"),
                response.getBody().getRoles());
    }

    @Test
    void shouldMapEmptyRoles() {

        user.setRoles(Set.of());

        when(business.findById(1L))
                .thenReturn(user);

        ResponseEntity<UserResponse> response =
                controller.findById(1L);

        assertNotNull(response.getBody());
        assertTrue(response.getBody().getRoles().isEmpty());
    }

    @Test
    void shouldMapInactiveUser() {

        user.setActive(false);

        when(business.findById(1L))
                .thenReturn(user);

        ResponseEntity<UserResponse> response =
                controller.findById(1L);

        assertNotNull(response.getBody());
        assertFalse(response.getBody().getActive());
    }

    @Test
    void shouldMapUserWithoutPhone() {

        user.setPhone(null);

        when(business.findById(1L))
                .thenReturn(user);

        ResponseEntity<UserResponse> response =
                controller.findById(1L);

        assertNotNull(response.getBody());
        assertNull(response.getBody().getPhone());
    }

    @Test
    void shouldReturnTrueWhenEmailExists() {

        when(business.emailExists("carlos@jobi.test"))
                .thenReturn(true);

        assertTrue(service.emailExists("carlos@jobi.test"));

        verify(business).emailExists("carlos@jobi.test");
    }

    @Test
    void shouldReturnFalseWhenEmailDoesNotExist() {

        when(business.emailExists("nuevo@jobi.test"))
                .thenReturn(false);

        assertFalse(service.emailExists("nuevo@jobi.test"));

        verify(business).emailExists("nuevo@jobi.test");
    }

    private void assertUserResponse(UserResponse response) {

        assertNotNull(response);

        assertAll(
                () -> assertEquals(1L, response.getId()),
                () -> assertEquals("Carlos", response.getFirstName()),
                () -> assertEquals("Quispe", response.getLastName()),
                () -> assertEquals(
                        "carlos@jobi.test", response.getEmail()),
                () -> assertEquals("987654321", response.getPhone()),
                () -> assertTrue(response.getActive()),
                () -> assertEquals(
                        REGISTERED_AT, response.getRegisteredAt()),
                () -> assertEquals(
                        Set.of("TRABAJADOR"), response.getRoles())
        );
    }
}
