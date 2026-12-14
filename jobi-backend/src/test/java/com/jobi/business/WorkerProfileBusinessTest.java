
package com.jobi.business;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.util.Optional;
import java.util.Set;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import com.jobi.dto.request.WorkerProfileRequest;
import com.jobi.entity.Role;
import com.jobi.entity.User;
import com.jobi.entity.WorkerProfile;
import com.jobi.repository.UserRepository;
import com.jobi.repository.WorkerProfileRepository;

class WorkerProfileBusinessTest {

    private static final Long USER_ID = 1L;
    private static final String EMAIL = "worker@example.test";

    private WorkerProfileRepository profileRepository;
    private UserRepository userRepository;
    private WorkerProfileBusiness business;

    @BeforeEach
    void setUp() {
        profileRepository = mock(WorkerProfileRepository.class);
        userRepository = mock(UserRepository.class);

        business = new WorkerProfileBusiness(
                profileRepository,
                userRepository);
    }

    private User createUser(boolean active, Set<Role> roles) {
        return User.builder()
                .id(USER_ID)
                .name("Carlos")
                .lastName("Quispe")
                .email(EMAIL)
                .active(active)
                .roles(roles)
                .build();
    }

    private Set<Role> workerRoles() {
        return Set.of(
                Role.builder()
                        .name("TRABAJADOR")
                        .build());
    }

    private User authenticateWorker() {
        User user = createUser(true, workerRoles());

        when(userRepository.findByEmail(EMAIL))
                .thenReturn(Optional.of(user));

        return user;
    }

    private WorkerProfileRequest createRequest() {
        return WorkerProfileRequest.builder()
                .occupation("  Desarrollador de software  ")
                .description("Desarrollo de aplicaciones web")
                .skills("Java, Angular, MySQL")
                .experience("Dos años de experiencia")
                .practicalExperience("Proyectos universitarios")
                .location("Abancay")
                .availability("Tiempo completo")
                .build();
    }

    private WorkerProfile createProfile(User user) {
        return WorkerProfile.builder()
                .id(10L)
                .user(user)
                .occupation("Ocupacion anterior")
                .build();
    }

    private void assertProfileData(WorkerProfile profile) {
        assertEquals(
                "Desarrollador de software",
                profile.getOccupation());

        assertEquals(
                "Desarrollo de aplicaciones web",
                profile.getDescription());

        assertEquals(
                "Java, Angular, MySQL",
                profile.getSkills());

        assertEquals(
                "Dos años de experiencia",
                profile.getExperience());

        assertEquals(
                "Proyectos universitarios",
                profile.getPracticalExperience());

        assertEquals("Abancay", profile.getLocation());

        assertEquals(
                "Tiempo completo",
                profile.getAvailability());
    }

    @Test
    void createProfileSuccessfully() {
        User user = authenticateWorker();

        when(profileRepository.existsByUserId(USER_ID))
                .thenReturn(false);

        when(profileRepository.save(any(WorkerProfile.class)))
                .thenAnswer(invocation ->
                        invocation.getArgument(0));

        WorkerProfile result = business.createProfile(
                EMAIL,
                createRequest());

        assertSame(user, result.getUser());
        assertProfileData(result);

        verify(profileRepository).existsByUserId(USER_ID);
        verify(profileRepository).save(result);
    }

    @Test
    void createProfileRejectsDuplicateProfile() {
        authenticateWorker();

        when(profileRepository.existsByUserId(USER_ID))
                .thenReturn(true);

        WorkerProfileRequest request = createRequest();

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> business.createProfile(EMAIL, request));

        assertEquals(
                HttpStatus.CONFLICT,
                exception.getStatusCode());

        verify(profileRepository, never())
                .save(any(WorkerProfile.class));
    }

    @Test
    void missingAuthenticatedUserReturnsUnauthorized() {
        when(userRepository.findByEmail(EMAIL))
                .thenReturn(Optional.empty());

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> business.getMyProfile(EMAIL));

        assertEquals(
                HttpStatus.UNAUTHORIZED,
                exception.getStatusCode());

        verifyNoInteractions(profileRepository);
    }

    @Test
    void inactiveWorkerCannotManageProfile() {
        User user = createUser(false, workerRoles());

        when(userRepository.findByEmail(EMAIL))
                .thenReturn(Optional.of(user));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> business.getMyProfile(EMAIL));

        assertEquals(
                HttpStatus.FORBIDDEN,
                exception.getStatusCode());

        verifyNoInteractions(profileRepository);
    }

    @Test
    void employerCannotManageWorkerProfile() {
        User user = createUser(
                true,
                Set.of(Role.builder()
                        .name("EMPLEADOR")
                        .build()));

        when(userRepository.findByEmail(EMAIL))
                .thenReturn(Optional.of(user));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> business.getMyProfile(EMAIL));

        assertEquals(
                HttpStatus.FORBIDDEN,
                exception.getStatusCode());

        verifyNoInteractions(profileRepository);
    }

    @Test
    void userWithoutRolesCannotManageProfile() {
        User user = createUser(true, Set.of());

        when(userRepository.findByEmail(EMAIL))
                .thenReturn(Optional.of(user));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> business.getMyProfile(EMAIL));

        assertEquals(
                HttpStatus.FORBIDDEN,
                exception.getStatusCode());

        verifyNoInteractions(profileRepository);
    }

    @Test
    void getMyProfileReturnsAuthenticatedWorkerProfile() {
        User user = authenticateWorker();
        WorkerProfile profile = createProfile(user);

        when(profileRepository.findByUserId(USER_ID))
                .thenReturn(Optional.of(profile));

        WorkerProfile result = business.getMyProfile(EMAIL);

        assertSame(profile, result);
        assertSame(user, result.getUser());

        verify(profileRepository).findByUserId(USER_ID);
    }

    @Test
    void getMyProfileReturnsNotFoundWhenProfileIsMissing() {
        authenticateWorker();

        when(profileRepository.findByUserId(USER_ID))
                .thenReturn(Optional.empty());

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> business.getMyProfile(EMAIL));

        assertEquals(
                HttpStatus.NOT_FOUND,
                exception.getStatusCode());
    }

    @Test
    void updateProfileSuccessfully() {
        User user = authenticateWorker();
        WorkerProfile profile = createProfile(user);

        when(profileRepository.findByUserId(USER_ID))
                .thenReturn(Optional.of(profile));

        when(profileRepository.saveAndFlush(profile))
                .thenReturn(profile);

        WorkerProfile result = business.updateProfile(
                EMAIL,
                createRequest());

        assertSame(profile, result);
        assertSame(user, result.getUser());
        assertEquals(10L, result.getId());

        assertProfileData(result);

        verify(profileRepository).saveAndFlush(profile);
    }

    @Test
    void updateProfileRejectsMissingProfile() {
        authenticateWorker();

        when(profileRepository.findByUserId(USER_ID))
                .thenReturn(Optional.empty());

        WorkerProfileRequest request = createRequest();

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> business.updateProfile(EMAIL, request));

        assertEquals(
                HttpStatus.NOT_FOUND,
                exception.getStatusCode());

        verify(profileRepository, never())
                .saveAndFlush(any(WorkerProfile.class));
    }

    @Test
    void findByUserReturnsExistingProfile() {
        User user = createUser(true, workerRoles());
        WorkerProfile profile = createProfile(user);

        when(profileRepository.findByUserId(USER_ID))
                .thenReturn(Optional.of(profile));

        assertSame(profile, business.findByUser(USER_ID));

        verify(profileRepository).findByUserId(USER_ID);
    }

    @Test
    void findByUserRejectsMissingProfile() {
        when(profileRepository.findByUserId(USER_ID))
                .thenReturn(Optional.empty());

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> business.findByUser(USER_ID));

        assertEquals(
                HttpStatus.NOT_FOUND,
                exception.getStatusCode());
    }
}
