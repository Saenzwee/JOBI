package com.jobi.business;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;
import java.util.Set;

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

    @Test
    void employerCanUpdateOwnProfile() {
        EmployerProfileRepository profileRepository =
                mock(EmployerProfileRepository.class);
        UserRepository userRepository = mock(UserRepository.class);
        User employer = User.builder()
                .id(12L)
                .email("employer@example.test")
                .active(true)
                .roles(Set.of(Role.builder().name("EMPLEADOR").build()))
                .build();
        EmployerProfile profile = EmployerProfile.builder()
                .id(4L)
                .user(employer)
                .employerType("Empresa")
                .companyName("Nombre anterior")
                .build();
        when(userRepository.findByEmail(employer.getEmail()))
                .thenReturn(Optional.of(employer));
        when(profileRepository.findByUserId(employer.getId()))
                .thenReturn(Optional.of(profile));
        when(profileRepository.saveAndFlush(profile)).thenReturn(profile);
        EmployerProfileBusiness business = new EmployerProfileBusiness(
                profileRepository,
                userRepository);
        EmployerProfileRequest request = EmployerProfileRequest.builder()
                .userId(999L)
                .employerType("Empresa")
                .companyName("Nombre actualizado")
                .ruc("20123456789")
                .description("Descripción")
                .address("Dirección")
                .location("Abancay")
                .build();

        EmployerProfile updated = business.updateProfile(
                employer.getEmail(),
                request);

        assertEquals("Nombre actualizado", updated.getCompanyName());
        assertEquals("20123456789", updated.getRuc());
        assertEquals("Descripción", updated.getDescription());
        assertEquals("Dirección", updated.getAddress());
        assertEquals("Abancay", updated.getLocation());
        verify(profileRepository).saveAndFlush(profile);
    }

    @Test
    void nonEmployerCannotUpdateEmployerProfile() {
        EmployerProfileRepository profileRepository =
                mock(EmployerProfileRepository.class);
        UserRepository userRepository = mock(UserRepository.class);
        User worker = User.builder()
                .id(12L)
                .email("worker@example.test")
                .active(true)
                .roles(Set.of(Role.builder().name("TRABAJADOR").build()))
                .build();
        when(userRepository.findByEmail(worker.getEmail()))
                .thenReturn(Optional.of(worker));
        EmployerProfileBusiness business = new EmployerProfileBusiness(
                profileRepository,
                userRepository);
        EmployerProfileRequest request = EmployerProfileRequest.builder()
                .employerType("Empresa")
                .build();

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> business.updateProfile(worker.getEmail(), request));

        assertEquals(HttpStatus.FORBIDDEN, exception.getStatusCode());
        verify(profileRepository, never()).findByUserId(12L);
    }

    @Test
    void missingEmployerProfileReturnsNotFound() {
        EmployerProfileRepository profileRepository =
                mock(EmployerProfileRepository.class);
        UserRepository userRepository = mock(UserRepository.class);
        User employer = User.builder()
                .id(12L)
                .email("employer@example.test")
                .active(true)
                .roles(Set.of(Role.builder().name("EMPLEADOR").build()))
                .build();
        when(userRepository.findByEmail(employer.getEmail()))
                .thenReturn(Optional.of(employer));
        when(profileRepository.findByUserId(12L))
                .thenReturn(Optional.empty());
        EmployerProfileBusiness business = new EmployerProfileBusiness(
                profileRepository,
                userRepository);

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> business.findByUser(employer.getEmail(), 12L));

        assertEquals(HttpStatus.NOT_FOUND, exception.getStatusCode());
    }

    @Test
    void employerCannotReadAnotherEmployersProfile() {
        EmployerProfileRepository profileRepository =
                mock(EmployerProfileRepository.class);
        UserRepository userRepository = mock(UserRepository.class);
        User employer = User.builder()
                .id(12L)
                .email("employer@example.test")
                .active(true)
                .roles(Set.of(Role.builder().name("EMPLEADOR").build()))
                .build();
        when(userRepository.findByEmail(employer.getEmail()))
                .thenReturn(Optional.of(employer));
        EmployerProfileBusiness business = new EmployerProfileBusiness(
                profileRepository,
                userRepository);

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> business.findByUser(employer.getEmail(), 55L));

        assertEquals(HttpStatus.FORBIDDEN, exception.getStatusCode());
        verify(profileRepository, never()).findByUserId(55L);
    }
}
