
package com.jobi.business;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;
import java.util.Set;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.crypto.password.PasswordEncoder;

import com.jobi.dto.request.UserRequest;
import com.jobi.entity.Role;
import com.jobi.entity.User;
import com.jobi.repository.RoleRepository;
import com.jobi.repository.UserRepository;

class UserBusinessTest {

    private static final String EMAIL = "worker@example.test";
    private static final String PASSWORD = "password-de-prueba";
    private static final String ENCODED_PASSWORD = "hash-de-prueba";

    private UserRepository userRepository;
    private RoleRepository roleRepository;
    private PasswordEncoder passwordEncoder;
    private UserBusiness business;

    @BeforeEach
    void setUp() {
        userRepository = mock(UserRepository.class);
        roleRepository = mock(RoleRepository.class);
        passwordEncoder = mock(PasswordEncoder.class);

        business = new UserBusiness(
                userRepository,
                roleRepository,
                passwordEncoder);
    }

    private User createUser() {
        return User.builder()
                .id(1L)
                .name("Carlos")
                .lastName("Quispe")
                .email(EMAIL)
                .active(true)
                .build();
    }

    private UserRequest createRequest(String accountType) {
        UserRequest request = mock(UserRequest.class);

        when(request.getFirstName()).thenReturn("Carlos");
        when(request.getLastName()).thenReturn("Quispe");
        when(request.getEmail()).thenReturn(EMAIL);
        when(request.getPassword()).thenReturn(PASSWORD);
        when(request.getPhone()).thenReturn("999888777");
        when(request.getAccountType()).thenReturn(accountType);

        return request;
    }

    @Test
    void listUsersReturnsRegisteredUsers() {
        User user = createUser();

        when(userRepository.findAll())
                .thenReturn(List.of(user));

        List<User> result = business.listUsers();

        assertEquals(List.of(user), result);
        verify(userRepository).findAll();
    }

    @Test
    void listUsersReturnsEmptyListWhenNoUsersExist() {
        when(userRepository.findAll())
                .thenReturn(List.of());

        assertTrue(business.listUsers().isEmpty());
    }

    @Test
    void findByIdReturnsExistingUser() {
        User user = createUser();

        when(userRepository.findById(1L))
                .thenReturn(Optional.of(user));

        assertEquals(user, business.findById(1L));
        verify(userRepository).findById(1L);
    }

    @Test
    void findByIdRejectsMissingUser() {
        when(userRepository.findById(99L))
                .thenReturn(Optional.empty());

        RuntimeException exception = assertThrows(
                RuntimeException.class,
                () -> business.findById(99L));

        assertTrue(exception.getMessage().contains("99"));
    }

    @Test
    void findByEmailReturnsExistingUser() {
        User user = createUser();

        when(userRepository.findByEmail(EMAIL))
                .thenReturn(Optional.of(user));

        assertEquals(user, business.findByEmail(EMAIL));
        verify(userRepository).findByEmail(EMAIL);
    }

    @Test
    void findByEmailRejectsMissingUser() {
        when(userRepository.findByEmail(EMAIL))
                .thenReturn(Optional.empty());

        RuntimeException exception = assertThrows(
                RuntimeException.class,
                () -> business.findByEmail(EMAIL));

        assertTrue(exception.getMessage().contains(EMAIL));
    }

    @Test
    void emailExistsReturnsTrueForRegisteredEmail() {
        when(userRepository.existsByEmail(EMAIL))
                .thenReturn(true);

        assertTrue(business.emailExists(EMAIL));
    }

    @Test
    void emailExistsReturnsFalseForUnregisteredEmail() {
        when(userRepository.existsByEmail(EMAIL))
                .thenReturn(false);

        assertFalse(business.emailExists(EMAIL));
    }

    private void verifySuccessfulRegistration(String accountType) {
        UserRequest request = createRequest(accountType);

        Role role = Role.builder()
                .name(accountType)
                .build();

        when(userRepository.existsByEmail(EMAIL))
                .thenReturn(false);

        when(roleRepository.findByName(accountType))
                .thenReturn(Optional.of(role));

        when(passwordEncoder.encode(PASSWORD))
                .thenReturn(ENCODED_PASSWORD);

        when(userRepository.save(any(User.class)))
                .thenAnswer(invocation ->
                        invocation.getArgument(0));

        User result = business.registerUser(request);

        assertEquals("Carlos", result.getName());
        assertEquals("Quispe", result.getLastName());
        assertEquals(EMAIL, result.getEmail());
        assertEquals("999888777", result.getPhone());
        assertEquals(ENCODED_PASSWORD, result.getPasswordHash());
        assertNotEquals(PASSWORD, result.getPasswordHash());
        assertEquals(Boolean.TRUE, result.getActive());
        assertEquals(Set.of(role), result.getRoles());

        verify(roleRepository).findByName(accountType);
        verify(passwordEncoder).encode(PASSWORD);
        verify(userRepository).save(result);
    }

    @Test
    void registerWorkerSuccessfully() {
        verifySuccessfulRegistration("TRABAJADOR");
    }

    @Test
    void registerEmployerSuccessfully() {
        verifySuccessfulRegistration("EMPLEADOR");
    }

    @Test
    void registerRejectsDuplicateEmail() {
        UserRequest request = createRequest("TRABAJADOR");

        when(userRepository.existsByEmail(EMAIL))
                .thenReturn(true);

        assertThrows(
                IllegalArgumentException.class,
                () -> business.registerUser(request));

        verifyNoInteractions(roleRepository, passwordEncoder);
        verify(userRepository, never()).save(any(User.class));
    }

    @Test
    void registerRejectsAdministratorAccount() {
        UserRequest request = createRequest("ADMIN");

        when(userRepository.existsByEmail(EMAIL))
                .thenReturn(false);

        assertThrows(
                IllegalArgumentException.class,
                () -> business.registerUser(request));

        verifyNoInteractions(roleRepository, passwordEncoder);
        verify(userRepository, never()).save(any(User.class));
    }

    @Test
    void registerRejectsNullAccountType() {
        UserRequest request = createRequest(null);

        when(userRepository.existsByEmail(EMAIL))
                .thenReturn(false);

        assertThrows(
                IllegalArgumentException.class,
                () -> business.registerUser(request));

        verifyNoInteractions(roleRepository, passwordEncoder);
        verify(userRepository, never()).save(any(User.class));
    }

    @Test
    void registerRejectsMissingRole() {
        UserRequest request = createRequest("TRABAJADOR");

        when(userRepository.existsByEmail(EMAIL))
                .thenReturn(false);

        when(roleRepository.findByName("TRABAJADOR"))
                .thenReturn(Optional.empty());

        RuntimeException exception = assertThrows(
                RuntimeException.class,
                () -> business.registerUser(request));

        assertTrue(exception.getMessage().contains("TRABAJADOR"));

        verifyNoInteractions(passwordEncoder);
        verify(userRepository, never()).save(any(User.class));
    }
}
