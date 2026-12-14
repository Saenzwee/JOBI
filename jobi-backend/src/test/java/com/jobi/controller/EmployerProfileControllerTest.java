package com.jobi.controller;

import com.jobi.business.EmployerProfileBusiness;
import com.jobi.dto.request.EmployerProfileRequest;
import com.jobi.dto.response.EmployerProfileResponse;
import com.jobi.entity.EmployerProfile;
import com.jobi.entity.User;
import com.jobi.service.EmployerProfileService;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class EmployerProfileControllerTest {

    private static final String EMAIL = "empleador@jobi.com";
    private static final Long USER_ID = 10L;
    private static final Long PROFILE_ID = 20L;

    @Mock
    private EmployerProfileService service;

    @Mock
    private EmployerProfileBusiness business;

    @Mock
    private UserDetails userDetails;

    private EmployerProfileController controller;

    private EmployerProfileService realService;

    private EmployerProfileRequest request;

    private EmployerProfile profile;

    private LocalDateTime updatedAt;

    @BeforeEach
    void setUp() {

        controller = new EmployerProfileController(service);

        realService = new EmployerProfileService(business);

        updatedAt = LocalDateTime.of(
                2026, 12, 14, 9, 0
        );

        request = EmployerProfileRequest.builder()
                .userId(USER_ID)
                .employerType("EMPRESA")
                .companyName("Tech Apurimac")
                .ruc("20123456789")
                .description("Empresa de desarrollo de software")
                .address("Av. Principal 123")
                .location("Abancay")
                .build();

        User user = mock(User.class);

        profile = mock(EmployerProfile.class);

        lenient().when(user.getId())
                .thenReturn(USER_ID);

        lenient().when(profile.getId())
                .thenReturn(PROFILE_ID);

        lenient().when(profile.getUser())
                .thenReturn(user);

        lenient().when(profile.getEmployerType())
                .thenReturn("EMPRESA");

        lenient().when(profile.getCompanyName())
                .thenReturn("Tech Apurimac");

        lenient().when(profile.getRuc())
                .thenReturn("20123456789");

        lenient().when(profile.getDescription())
                .thenReturn("Empresa de desarrollo de software");

        lenient().when(profile.getAddress())
                .thenReturn("Av. Principal 123");

        lenient().when(profile.getLocation())
                .thenReturn("Abancay");

        lenient().when(profile.getUpdatedAt())
                .thenReturn(updatedAt);

        lenient().when(userDetails.getUsername())
                .thenReturn(EMAIL);
    }

    // ==========================================
    // PRUEBAS DEL CONTROLADOR
    // ==========================================

    @Test
    void shouldCreateEmployerProfile() {

        when(service.createProfile(EMAIL, request))
                .thenReturn(profile);

        EmployerProfileResponse response =
                controller.createProfile(userDetails, request);

        assertProfileResponse(response);

        verify(service).createProfile(EMAIL, request);
    }

    @Test
    void shouldFindEmployerProfileByUser() {

        when(service.findByUser(EMAIL, USER_ID))
                .thenReturn(profile);

        ResponseEntity<EmployerProfileResponse> response =
                controller.findByUser(userDetails, USER_ID);

        assertEquals(HttpStatus.OK, response.getStatusCode());

        assertProfileResponse(response.getBody());

        verify(service).findByUser(EMAIL, USER_ID);
    }

    @Test
    void shouldUpdateEmployerProfile() {

        when(service.updateProfile(EMAIL, request))
                .thenReturn(profile);

        EmployerProfileResponse response =
                controller.updateMyProfile(userDetails, request);

        assertProfileResponse(response);

        verify(service).updateProfile(EMAIL, request);
    }

    @Test
    void shouldPropagateConflictWhenProfileAlreadyExists() {

        ResponseStatusException exception =
                new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "El perfil ya existe"
                );

        when(service.createProfile(EMAIL, request))
                .thenThrow(exception);

        ResponseStatusException result = assertThrows(
                ResponseStatusException.class,
                () -> controller.createProfile(
                        userDetails, request
                )
        );

        assertEquals(
                HttpStatus.CONFLICT,
                result.getStatusCode()
        );

        verify(service).createProfile(EMAIL, request);
    }

    @Test
    void shouldPropagateNotFoundWhenProfileDoesNotExist() {

        when(service.findByUser(EMAIL, USER_ID))
                .thenThrow(new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Perfil no encontrado"
                ));

        ResponseStatusException result = assertThrows(
                ResponseStatusException.class,
                () -> controller.findByUser(
                        userDetails, USER_ID
                )
        );

        assertEquals(
                HttpStatus.NOT_FOUND,
                result.getStatusCode()
        );

        verify(service).findByUser(EMAIL, USER_ID);
    }

    @Test
    void shouldPropagateForbiddenWhenAccessIsDenied() {

        when(service.findByUser(EMAIL, USER_ID))
                .thenThrow(new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "Acceso denegado"
                ));

        ResponseStatusException result = assertThrows(
                ResponseStatusException.class,
                () -> controller.findByUser(
                        userDetails, USER_ID
                )
        );

        assertEquals(
                HttpStatus.FORBIDDEN,
                result.getStatusCode()
        );

        verify(service).findByUser(EMAIL, USER_ID);
    }

    @Test
    void shouldPropagateBadRequestWhenUpdatingProfile() {

        when(service.updateProfile(EMAIL, request))
                .thenThrow(new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Datos invalidos"
                ));

        ResponseStatusException result = assertThrows(
                ResponseStatusException.class,
                () -> controller.updateMyProfile(
                        userDetails, request
                )
        );

        assertEquals(
                HttpStatus.BAD_REQUEST,
                result.getStatusCode()
        );

        verify(service).updateProfile(EMAIL, request);
    }

    @Test
    void shouldPropagateNotFoundWhenUpdatingMissingProfile() {

        when(service.updateProfile(EMAIL, request))
                .thenThrow(new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Perfil no encontrado"
                ));

        ResponseStatusException result = assertThrows(
                ResponseStatusException.class,
                () -> controller.updateMyProfile(
                        userDetails, request
                )
        );

        assertEquals(
                HttpStatus.NOT_FOUND,
                result.getStatusCode()
        );

        verify(service).updateProfile(EMAIL, request);
    }

    // ==========================================
    // PRUEBAS DEL SERVICIO
    // ==========================================

    @Test
    void serviceShouldCreateProfile() {

        when(business.createProfile(EMAIL, request))
                .thenReturn(profile);

        EmployerProfile result =
                realService.createProfile(EMAIL, request);

        assertSame(profile, result);

        verify(business).createProfile(EMAIL, request);
    }

    @Test
    void serviceShouldFindProfileByUser() {

        when(business.findByUser(EMAIL, USER_ID))
                .thenReturn(profile);

        EmployerProfile result =
                realService.findByUser(EMAIL, USER_ID);

        assertSame(profile, result);

        verify(business).findByUser(EMAIL, USER_ID);
    }

    @Test
    void serviceShouldUpdateProfile() {

        when(business.updateProfile(EMAIL, request))
                .thenReturn(profile);

        EmployerProfile result =
                realService.updateProfile(EMAIL, request);

        assertSame(profile, result);

        verify(business).updateProfile(EMAIL, request);
    }

    @Test
    void serviceShouldPropagateCreateException() {

        ResponseStatusException exception =
                new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "El perfil ya existe"
                );

        when(business.createProfile(EMAIL, request))
                .thenThrow(exception);

        ResponseStatusException result = assertThrows(
                ResponseStatusException.class,
                () -> realService.createProfile(
                        EMAIL, request
                )
        );

        assertSame(exception, result);

        verify(business).createProfile(EMAIL, request);
    }

    @Test
    void serviceShouldPropagateFindException() {

        ResponseStatusException exception =
                new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Perfil no encontrado"
                );

        when(business.findByUser(EMAIL, USER_ID))
                .thenThrow(exception);

        ResponseStatusException result = assertThrows(
                ResponseStatusException.class,
                () -> realService.findByUser(
                        EMAIL, USER_ID
                )
        );

        assertSame(exception, result);

        verify(business).findByUser(EMAIL, USER_ID);
    }

    @Test
    void serviceShouldPropagateUpdateException() {

        ResponseStatusException exception =
                new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Datos invalidos"
                );

        when(business.updateProfile(EMAIL, request))
                .thenThrow(exception);

        ResponseStatusException result = assertThrows(
                ResponseStatusException.class,
                () -> realService.updateProfile(
                        EMAIL, request
                )
        );

        assertSame(exception, result);

        verify(business).updateProfile(EMAIL, request);
    }

    // ==========================================
    // INTEGRACION CONTROLADOR Y SERVICIO
    // ==========================================

    @Test
    void shouldCreateProfileThroughService() {

        EmployerProfileController realController =
                new EmployerProfileController(realService);

        when(business.createProfile(EMAIL, request))
                .thenReturn(profile);

        EmployerProfileResponse response =
                realController.createProfile(
                        userDetails, request
                );

        assertProfileResponse(response);

        verify(business).createProfile(EMAIL, request);
    }

    @Test
    void shouldFindProfileThroughService() {

        EmployerProfileController realController =
                new EmployerProfileController(realService);

        when(business.findByUser(EMAIL, USER_ID))
                .thenReturn(profile);

        ResponseEntity<EmployerProfileResponse> response =
                realController.findByUser(
                        userDetails, USER_ID
                );

        assertEquals(HttpStatus.OK, response.getStatusCode());

        assertProfileResponse(response.getBody());

        verify(business).findByUser(EMAIL, USER_ID);
    }

    @Test
    void shouldUpdateProfileThroughService() {

        EmployerProfileController realController =
                new EmployerProfileController(realService);

        when(business.updateProfile(EMAIL, request))
                .thenReturn(profile);

        EmployerProfileResponse response =
                realController.updateMyProfile(
                        userDetails, request
                );

        assertProfileResponse(response);

        verify(business).updateProfile(EMAIL, request);
    }

    // ==========================================
    // VALIDACION DE LA RESPUESTA
    // ==========================================

    private void assertProfileResponse(
            EmployerProfileResponse response) {

        assertNotNull(response);

        assertAll(
                () -> assertEquals(
                        PROFILE_ID, response.getId()
                ),
                () -> assertEquals(
                        USER_ID, response.getUserId()
                ),
                () -> assertEquals(
                        "EMPRESA", response.getEmployerType()
                ),
                () -> assertEquals(
                        "Tech Apurimac", response.getCompanyName()
                ),
                () -> assertEquals(
                        "20123456789", response.getRuc()
                ),
                () -> assertEquals(
                        "Empresa de desarrollo de software",
                        response.getDescription()
                ),
                () -> assertEquals(
                        "Av. Principal 123", response.getAddress()
                ),
                () -> assertEquals(
                        "Abancay", response.getLocation()
                ),
                () -> assertEquals(
                        updatedAt, response.getUpdatedAt()
                )
        );
    }
}