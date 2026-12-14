
package com.jobi.business;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.util.Optional;
import java.util.Set;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UsernameNotFoundException;

import com.jobi.dto.request.LoginRequest;
import com.jobi.dto.response.LoginResponse;
import com.jobi.entity.Role;
import com.jobi.entity.User;
import com.jobi.repository.UserRepository;
import com.jobi.security.JwtService;

class AuthBusinessTest {

    private static final String EMAIL = "worker@example.test";
    private static final String PASSWORD = "test-password";
    private static final String TOKEN = "token-jwt-de-prueba";

    private AuthenticationManager authenticationManager;
    private UserRepository userRepository;
    private JwtService jwtService;
    private AuthBusiness business;

    private LoginRequest request;
    private Authentication authentication;
    private UserDetails userDetails;

    @BeforeEach
    void setUp() {
        authenticationManager = mock(AuthenticationManager.class);
        userRepository = mock(UserRepository.class);
        jwtService = mock(JwtService.class);

        business = new AuthBusiness(
                authenticationManager,
                userRepository,
                jwtService);

        request = mock(LoginRequest.class);

        when(request.getEmail()).thenReturn(EMAIL);
        when(request.getPassword()).thenReturn(PASSWORD);

        authentication = mock(Authentication.class);
        userDetails = mock(UserDetails.class);
    }

    private void configureAuthentication() {
        when(authenticationManager.authenticate(
                any(UsernamePasswordAuthenticationToken.class)))
                .thenReturn(authentication);

        when(authentication.getPrincipal())
                .thenReturn(userDetails);

        when(userDetails.getUsername())
                .thenReturn(EMAIL);
    }

    private User createUser(Set<Role> roles) {
        return User.builder()
                .id(1L)
                .name("Carlos")
                .lastName("Quispe")
                .email(EMAIL)
                .active(true)
                .roles(roles)
                .build();
    }

    @Test
    void loginWithValidCredentialsReturnsTokenAndUserData() {
        configureAuthentication();

        User user = createUser(Set.of(
                Role.builder().name("TRABAJADOR").build()));

        when(userRepository.findByEmail(EMAIL))
                .thenReturn(Optional.of(user));

        when(jwtService.generateToken(userDetails))
                .thenReturn(TOKEN);

        LoginResponse response = business.login(request);

        assertEquals(TOKEN, response.getToken());
        assertEquals("Bearer", response.getTokenType());
        assertEquals(1L, response.getUserId());
        assertEquals("Carlos", response.getFirstName());
        assertEquals("Quispe", response.getLastName());
        assertEquals(EMAIL, response.getEmail());
        assertEquals(Set.of("TRABAJADOR"), response.getRoles());

        verify(authenticationManager).authenticate(
                new UsernamePasswordAuthenticationToken(
                        EMAIL, PASSWORD));

        verify(userRepository).findByEmail(EMAIL);
        verify(jwtService).generateToken(userDetails);
    }

    @Test
    void loginReturnsAllUserRoles() {
        configureAuthentication();

        User user = createUser(Set.of(
                Role.builder().name("TRABAJADOR").build(),
                Role.builder().name("EMPLEADOR").build()));

        when(userRepository.findByEmail(EMAIL))
                .thenReturn(Optional.of(user));

        when(jwtService.generateToken(userDetails))
                .thenReturn(TOKEN);

        LoginResponse response = business.login(request);

        assertEquals(
                Set.of("TRABAJADOR", "EMPLEADOR"),
                response.getRoles());

        assertEquals(TOKEN, response.getToken());
    }

    @Test
    void loginWithInvalidCredentialsIsRejected() {
        when(authenticationManager.authenticate(
                any(UsernamePasswordAuthenticationToken.class)))
                .thenThrow(new BadCredentialsException(
                        "Credenciales incorrectas"));

        assertThrows(
                BadCredentialsException.class,
                () -> business.login(request));

        verifyNoInteractions(userRepository, jwtService);
    }

    @Test
    void loginWithMissingUserThrowsException() {
        configureAuthentication();

        when(userRepository.findByEmail(EMAIL))
                .thenReturn(Optional.empty());

        assertThrows(
                UsernameNotFoundException.class,
                () -> business.login(request));

        verifyNoInteractions(jwtService);
    }

    @Test
    void loginPropagatesTokenGenerationFailure() {
        configureAuthentication();

        User user = createUser(Set.of(
                Role.builder().name("TRABAJADOR").build()));

        when(userRepository.findByEmail(EMAIL))
                .thenReturn(Optional.of(user));

        when(jwtService.generateToken(userDetails))
                .thenThrow(new IllegalStateException(
                        "No se pudo generar el token"));

        assertThrows(
                IllegalStateException.class,
                () -> business.login(request));

        verify(jwtService).generateToken(userDetails);
    }
}
