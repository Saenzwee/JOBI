
package com.jobi.controller;

import com.jobi.business.WorkerProfileBusiness;
import com.jobi.dto.request.WorkerProfileRequest;
import com.jobi.dto.response.WorkerProfileResponse;
import com.jobi.entity.User;
import com.jobi.entity.WorkerProfile;
import com.jobi.service.WorkerProfileService;

import jakarta.validation.Validation;
import jakarta.validation.Validator;
import jakarta.validation.ValidatorFactory;

import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class WorkerProfileControllerTest {

    private static final String EMAIL = "trabajador@jobi.test";
    private static final Long USER_ID = 1L;
    private static final Long PROFILE_ID = 10L;

    private static final LocalDateTime UPDATED_AT =
            LocalDateTime.of(2026, 12, 14, 9, 0);

    private static ValidatorFactory validatorFactory;
    private static Validator validator;

    @Mock
    private WorkerProfileBusiness business;

    @Mock
    private UserDetails userDetails;

    private WorkerProfileService service;
    private WorkerProfileController controller;

    private WorkerProfileRequest request;

    @BeforeAll
    static void initializeValidator() {
        validatorFactory =
                Validation.buildDefaultValidatorFactory();

        validator = validatorFactory.getValidator();
    }

    @AfterAll
    static void closeValidator() {
        validatorFactory.close();
    }

    @BeforeEach
    void setUp() {

        service = new WorkerProfileService(business);

        controller = new WorkerProfileController(service);

        request = WorkerProfileRequest.builder()
                .occupation("Desarrollador de software")
                .description("Trabajador responsable")
                .skills("Java, Angular, MySQL")
                .experience("Dos años de experiencia")
                .practicalExperience("Desarrollo de aplicaciones web")
                .location("Abancay")
                .availability("Tiempo completo")
                .build();
    }

    private void mockAuthenticatedUser() {
        when(userDetails.getUsername()).thenReturn(EMAIL);
    }

    private WorkerProfile createProfile() {

        User user = mock(User.class);
        when(user.getId()).thenReturn(USER_ID);

        WorkerProfile profile = mock(WorkerProfile.class);

        when(profile.getId()).thenReturn(PROFILE_ID);
        when(profile.getUser()).thenReturn(user);

        when(profile.getOccupation())
                .thenReturn(request.getOccupation());

        when(profile.getDescription())
                .thenReturn(request.getDescription());

        when(profile.getSkills())
                .thenReturn(request.getSkills());

        when(profile.getExperience())
                .thenReturn(request.getExperience());

        when(profile.getPracticalExperience())
                .thenReturn(request.getPracticalExperience());

        when(profile.getLocation())
                .thenReturn(request.getLocation());

        when(profile.getAvailability())
                .thenReturn(request.getAvailability());

        when(profile.getUpdatedAt())
                .thenReturn(UPDATED_AT);

        return profile;
    }

    private void assertProfileResponse(
            WorkerProfileResponse response) {

        assertNotNull(response);

        assertAll(
                () -> assertEquals(
                        PROFILE_ID, response.getId()),

                () -> assertEquals(
                        USER_ID, response.getUserId()),

                () -> assertEquals(
                        request.getOccupation(),
                        response.getOccupation()),

                () -> assertEquals(
                        request.getDescription(),
                        response.getDescription()),

                () -> assertEquals(
                        request.getSkills(),
                        response.getSkills()),

                () -> assertEquals(
                        request.getExperience(),
                        response.getExperience()),

                () -> assertEquals(
                        request.getPracticalExperience(),
                        response.getPracticalExperience()),

                () -> assertEquals(
                        request.getLocation(),
                        response.getLocation()),

                () -> assertEquals(
                        request.getAvailability(),
                        response.getAvailability()),

                () -> assertEquals(
                        UPDATED_AT,
                        response.getUpdatedAt())
        );
    }

    @Test
    void shouldCreateWorkerProfile() {

        mockAuthenticatedUser();

        WorkerProfile profile = createProfile();

        when(business.createProfile(EMAIL, request))
                .thenReturn(profile);

        WorkerProfileResponse response =
                controller.createMyProfile(
                        userDetails, request);

        assertProfileResponse(response);

        verify(business).createProfile(EMAIL, request);
    }

    @Test
    void shouldGetMyWorkerProfile() {

        mockAuthenticatedUser();

        WorkerProfile profile = createProfile();

        when(business.getMyProfile(EMAIL))
                .thenReturn(profile);

        WorkerProfileResponse response =
                controller.getMyProfile(userDetails);

        assertProfileResponse(response);

        verify(business).getMyProfile(EMAIL);
    }

    @Test
    void shouldUpdateWorkerProfile() {

        mockAuthenticatedUser();

        request.setOccupation("Ingeniero de software");
        request.setSkills("Java, Spring Boot, Angular");
        request.setAvailability("Tiempo parcial");

        WorkerProfile profile = createProfile();

        when(business.updateProfile(EMAIL, request))
                .thenReturn(profile);

        WorkerProfileResponse response =
                controller.updateMyProfile(
                        userDetails, request);

        assertProfileResponse(response);

        verify(business).updateProfile(EMAIL, request);
    }

    @Test
    void shouldFindProfileByUserId() {

        WorkerProfile profile = mock(WorkerProfile.class);

        when(business.findByUser(USER_ID))
                .thenReturn(profile);

        WorkerProfile result =
                service.findByUser(USER_ID);

        assertSame(profile, result);

        verify(business).findByUser(USER_ID);
    }

    @Test
    void shouldPropagateDuplicateProfileException() {

        mockAuthenticatedUser();

        when(business.createProfile(EMAIL, request))
                .thenThrow(new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "El perfil ya existe"));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> controller.createMyProfile(
                        userDetails, request));

        assertEquals(
                HttpStatus.CONFLICT,
                exception.getStatusCode());

        verify(business).createProfile(EMAIL, request);
    }

    @Test
    void shouldPropagateProfileNotFound() {

        mockAuthenticatedUser();

        when(business.getMyProfile(EMAIL))
                .thenThrow(new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Perfil no encontrado"));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> controller.getMyProfile(userDetails));

        assertEquals(
                HttpStatus.NOT_FOUND,
                exception.getStatusCode());

        verify(business).getMyProfile(EMAIL);
    }

    @Test
    void shouldPropagateUpdateProfileNotFound() {

        mockAuthenticatedUser();

        when(business.updateProfile(EMAIL, request))
                .thenThrow(new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Perfil no encontrado"));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> controller.updateMyProfile(
                        userDetails, request));

        assertEquals(
                HttpStatus.NOT_FOUND,
                exception.getStatusCode());

        verify(business).updateProfile(EMAIL, request);
    }

    @Test
    void shouldPropagateFindByUserException() {

        when(business.findByUser(USER_ID))
                .thenThrow(new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Perfil no encontrado"));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> service.findByUser(USER_ID));

        assertEquals(
                HttpStatus.NOT_FOUND,
                exception.getStatusCode());

        verify(business).findByUser(USER_ID);
    }

    @Test
    void shouldMapOptionalNullFields() {

        mockAuthenticatedUser();

        request.setDescription(null);
        request.setSkills(null);
        request.setExperience(null);
        request.setPracticalExperience(null);
        request.setLocation(null);
        request.setAvailability(null);

        WorkerProfile profile = createProfile();

        when(business.getMyProfile(EMAIL))
                .thenReturn(profile);

        WorkerProfileResponse response =
                controller.getMyProfile(userDetails);

        assertProfileResponse(response);
    }

    private void assertInvalidProperty(String property) {

        assertTrue(
                validator.validate(request)
                        .stream()
                        .anyMatch(violation ->
                                violation.getPropertyPath()
                                        .toString()
                                        .equals(property)),
                "Se esperaba una violacion en " + property);
    }

    @Test
    void shouldAcceptValidRequest() {
        assertTrue(validator.validate(request).isEmpty());
    }

    @Test
    void shouldRejectNullOccupation() {

        request.setOccupation(null);

        assertInvalidProperty("occupation");
    }

    @Test
    void shouldRejectEmptyOccupation() {

        request.setOccupation("");

        assertInvalidProperty("occupation");
    }

    @Test
    void shouldRejectBlankOccupation() {

        request.setOccupation("   ");

        assertInvalidProperty("occupation");
    }

    @Test
    void shouldRejectExcessiveOccupationLength() {

        request.setOccupation("A".repeat(101));

        assertInvalidProperty("occupation");
    }

    @Test
    void shouldRejectExcessiveDescriptionLength() {

        request.setDescription("A".repeat(2001));

        assertInvalidProperty("description");
    }

    @Test
    void shouldRejectExcessiveSkillsLength() {

        request.setSkills("A".repeat(1001));

        assertInvalidProperty("skills");
    }

    @Test
    void shouldRejectExcessiveExperienceLength() {

        request.setExperience("A".repeat(2001));

        assertInvalidProperty("experience");
    }

    @Test
    void shouldRejectExcessivePracticalExperienceLength() {

        request.setPracticalExperience("A".repeat(2001));

        assertInvalidProperty("practicalExperience");
    }

    @Test
    void shouldRejectExcessiveLocationLength() {

        request.setLocation("A".repeat(101));

        assertInvalidProperty("location");
    }

    @Test
    void shouldRejectExcessiveAvailabilityLength() {

        request.setAvailability("A".repeat(101));

        assertInvalidProperty("availability");
    }

    @Test
    void shouldAcceptMaximumAllowedLengths() {

        request.setOccupation("A".repeat(100));
        request.setDescription("A".repeat(2000));
        request.setSkills("A".repeat(1000));
        request.setExperience("A".repeat(2000));
        request.setPracticalExperience("A".repeat(2000));
        request.setLocation("A".repeat(100));
        request.setAvailability("A".repeat(100));

        assertTrue(validator.validate(request).isEmpty());
    }

    @Test
    void shouldAcceptNullOptionalFields() {

        WorkerProfileRequest minimalRequest =
                WorkerProfileRequest.builder()
                        .occupation("Electricista")
                        .build();

        assertTrue(
                validator.validate(minimalRequest).isEmpty());
    }
}
