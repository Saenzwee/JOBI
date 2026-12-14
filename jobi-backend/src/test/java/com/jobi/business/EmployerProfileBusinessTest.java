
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

import com.jobi.dto.request.EmployerProfileRequest;
import com.jobi.entity.EmployerProfile;
import com.jobi.entity.Role;
import com.jobi.entity.User;
import com.jobi.repository.EmployerProfileRepository;
import com.jobi.repository.UserRepository;

class EmployerProfileBusinessTest {

    private static final Long USER_ID = 12L;
    private static final Long OTHER_USER_ID = 55L;
    private static final String EMAIL = "employer@example.test";

    private EmployerProfileRepository profileRepository;
    private UserRepository userRepository;
    private EmployerProfileBusiness business;

    @BeforeEach
    void setUp() {
        profileRepository = mock(EmployerProfileRepository.class);
        userRepository = mock(UserRepository.class);

        business = new EmployerProfileBusiness(
                profileRepository,
                userRepository);
    }

    private User createUser(String roleName, boolean active) {
        return User.builder()
                .id(USER_ID)
                .email(EMAIL)
                .active(active)
                .roles(Set.of(
                        Role.builder()
                                .name(roleName)
                                .build()))
                .build();
    }

    private User authenticateUser(String roleName, boolean active) {
        User user = createUser(roleName, active);

        when(userRepository.findByEmail(EMAIL))
                .thenReturn(Optional.of(user));

        return user;
    }

    private User authenticateEmployer() {
        return authenticateUser("EMPLEADOR", true);
    }

    private EmployerProfileRequest createRequest(Long userId) {
        return EmployerProfileRequest.builder()
                .userId(userId)
                .employerType("Empresa")
                .companyName("Tech Apurimac")
                .ruc("20123456789")
                .description("Desarrollo de software")
                .address("Av. Principal 123")
                .location("Abancay")
                .build();
    }

    private EmployerProfile createProfile(User user) {
        return EmployerProfile.builder()
                .id(4L)
                .user(user)
                .employerType("Empresa")
                .companyName("Nombre anterior")
                .build();
    }

    private void assertProfileData(EmployerProfile profile) {
        assertEquals("Empresa", profile.getEmployerType());
        assertEquals("Tech Apurimac", profile.getCompanyName());
        assertEquals("20123456789", profile.getRuc());
        assertEquals(
                "Desarrollo de software",
                profile.getDescription());
        assertEquals("Av. Principal 123", profile.getAddress());
        assertEquals("Abancay", profile.getLocation());
    }

    @Test
    void employerCanUpdateOwnProfile() {
        User employer = authenticateEmployer();
        EmployerProfile profile = createProfile(employer);

        when(profileRepository.findByUserId(USER_ID))
                .thenReturn(Optional.of(profile));

        when(profileRepository.saveAndFlush(profile))
                .thenReturn(profile);

        EmployerProfileRequest request = createRequest(999L);
        request.setEmployerType("  Empresa  ");

        EmployerProfile result = business.updateProfile(
                EMAIL,
                request);

        assertSame(profile, result);
        assertSame(employer, result.getUser());
        assertEquals(4L, result.getId());

        assertProfileData(result);

        verify(profileRepository).findByUserId(USER_ID);
        verify(profileRepository, never()).findByUserId(999L);
        verify(profileRepository).saveAndFlush(profile);
    }

    @Test
    void nonEmployerCannotUpdateEmployerProfile() {
        authenticateUser("TRABAJADOR", true);

        EmployerProfileRequest request = createRequest(USER_ID);

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> business.updateProfile(EMAIL, request));

        assertEquals(
                HttpStatus.FORBIDDEN,
                exception.getStatusCode());

        verifyNoInteractions(profileRepository);
    }

    @Test
    void missingEmployerProfileReturnsNotFound() {
        authenticateEmployer();

        when(profileRepository.findByUserId(USER_ID))
                .thenReturn(Optional.empty());

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> business.findByUser(EMAIL, USER_ID));

        assertEquals(
                HttpStatus.NOT_FOUND,
                exception.getStatusCode());
    }

    @Test
    void employerCannotReadAnotherEmployersProfile() {
        authenticateEmployer();

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> business.findByUser(EMAIL, OTHER_USER_ID));

        assertEquals(
                HttpStatus.FORBIDDEN,
                exception.getStatusCode());

        verifyNoInteractions(profileRepository);
    }

    @Test
    void employerCanCreateOwnProfile() {
        User employer = authenticateEmployer();

        when(profileRepository.existsByUserId(USER_ID))
                .thenReturn(false);

        when(profileRepository.save(any(EmployerProfile.class)))
                .thenAnswer(invocation ->
                        invocation.getArgument(0));

        EmployerProfile result = business.createProfile(
                EMAIL,
                createRequest(USER_ID));

        assertSame(employer, result.getUser());
        assertProfileData(result);

        verify(profileRepository).existsByUserId(USER_ID);
        verify(profileRepository).save(result);
    }

    @Test
    void employerCannotCreateProfileForAnotherUser() {
        authenticateEmployer();

        EmployerProfileRequest request =
                createRequest(OTHER_USER_ID);

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> business.createProfile(EMAIL, request));

        assertEquals(
                HttpStatus.FORBIDDEN,
                exception.getStatusCode());

        verifyNoInteractions(profileRepository);
    }

    @Test
    void workerCannotCreateEmployerProfile() {
        authenticateUser("TRABAJADOR", true);

        EmployerProfileRequest request = createRequest(USER_ID);

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> business.createProfile(EMAIL, request));

        assertEquals(
                HttpStatus.FORBIDDEN,
                exception.getStatusCode());

        verifyNoInteractions(profileRepository);
    }

    @Test
    void employerCannotCreateDuplicateProfile() {
        authenticateEmployer();

        when(profileRepository.existsByUserId(USER_ID))
                .thenReturn(true);

        EmployerProfileRequest request = createRequest(USER_ID);

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> business.createProfile(EMAIL, request));

        assertEquals(
                HttpStatus.CONFLICT,
                exception.getStatusCode());

        verify(profileRepository, never())
                .save(any(EmployerProfile.class));
    }

    @Test
    void employerCanReadOwnProfile() {
        User employer = authenticateEmployer();
        EmployerProfile profile = createProfile(employer);

        when(profileRepository.findByUserId(USER_ID))
                .thenReturn(Optional.of(profile));

        EmployerProfile result = business.findByUser(
                EMAIL,
                USER_ID);

        assertSame(profile, result);
        assertSame(employer, result.getUser());

        verify(profileRepository).findByUserId(USER_ID);
    }

    @Test
    void administratorCanReadAnotherEmployersProfile() {
        authenticateUser("ADMIN", true);

        User employer = User.builder()
                .id(OTHER_USER_ID)
                .email("other@example.test")
                .active(true)
                .roles(Set.of(
                        Role.builder()
                                .name("EMPLEADOR")
                                .build()))
                .build();

        EmployerProfile profile = createProfile(employer);

        when(profileRepository.findByUserId(OTHER_USER_ID))
                .thenReturn(Optional.of(profile));

        EmployerProfile result = business.findByUser(
                EMAIL,
                OTHER_USER_ID);

        assertSame(profile, result);
        assertSame(employer, result.getUser());

        verify(profileRepository).findByUserId(OTHER_USER_ID);
    }

    @Test
    void workerCannotReadEmployerProfile() {
        authenticateUser("TRABAJADOR", true);

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> business.findByUser(EMAIL, OTHER_USER_ID));

        assertEquals(
                HttpStatus.FORBIDDEN,
                exception.getStatusCode());

        verifyNoInteractions(profileRepository);
    }

    @Test
    void employerCannotUpdateMissingProfile() {
        authenticateEmployer();

        when(profileRepository.findByUserId(USER_ID))
                .thenReturn(Optional.empty());

        EmployerProfileRequest request = createRequest(USER_ID);

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> business.updateProfile(EMAIL, request));

        assertEquals(
                HttpStatus.NOT_FOUND,
                exception.getStatusCode());

        verify(profileRepository, never())
                .saveAndFlush(any(EmployerProfile.class));
    }

    @Test
    void missingAuthenticatedUserReturnsUnauthorized() {
        when(userRepository.findByEmail(EMAIL))
                .thenReturn(Optional.empty());

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> business.findByUser(EMAIL, USER_ID));

        assertEquals(
                HttpStatus.UNAUTHORIZED,
                exception.getStatusCode());

        verifyNoInteractions(profileRepository);
    }

    @Test
    void inactiveEmployerCannotManageProfile() {
        authenticateUser("EMPLEADOR", false);

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> business.findByUser(EMAIL, USER_ID));

        assertEquals(
                HttpStatus.FORBIDDEN,
                exception.getStatusCode());

        verifyNoInteractions(profileRepository);
    }
}