package com.jobi.business;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;
import java.util.Set;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import com.jobi.entity.EmploymentType;
import com.jobi.entity.EmployerProfile;
import com.jobi.entity.JobOffer;
import com.jobi.entity.Role;
import com.jobi.entity.User;
import com.jobi.repository.ApplicationRepository;
import com.jobi.repository.EmployerProfileRepository;
import com.jobi.repository.JobOfferRepository;
import com.jobi.repository.UserRepository;

class JobOfferBusinessTest {

    private static final String EMPLOYER_EMAIL = "employer@example.test";

    private JobOfferRepository jobOfferRepository;
    private ApplicationRepository applicationRepository;
    private JobOfferBusiness business;
    private JobOffer jobOffer;

    @BeforeEach
    void setUp() {
        jobOfferRepository = mock(JobOfferRepository.class);
        EmployerProfileRepository employerProfileRepository =
                mock(EmployerProfileRepository.class);
        applicationRepository = mock(ApplicationRepository.class);
        UserRepository userRepository = mock(UserRepository.class);

        User employerUser = User.builder()
                .id(2L)
                .email(EMPLOYER_EMAIL)
                .active(true)
                .roles(Set.of(Role.builder().name("EMPLEADOR").build()))
                .build();
        EmployerProfile employer = EmployerProfile.builder()
                .id(20L)
                .user(employerUser)
                .build();
        jobOffer = JobOffer.builder()
                .id(30L)
                .employer(employer)
                .employmentType(EmploymentType.FORMAL)
                .build();

        when(userRepository.findByEmail(EMPLOYER_EMAIL))
                .thenReturn(Optional.of(employerUser));
        when(jobOfferRepository.findForUpdate(30L))
                .thenReturn(Optional.of(jobOffer));
        when(applicationRepository.countByJobOfferId(30L))
                .thenReturn(1L);

        business = new JobOfferBusiness(
                jobOfferRepository,
                employerProfileRepository,
                applicationRepository,
                userRepository);
    }

    @Test
    void cannotChangeEmploymentTypeAfterApplicationsExist() {
        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> business.updateEmploymentType(
                        EMPLOYER_EMAIL,
                        30L,
                        EmploymentType.INFORMAL));

        assertEquals(HttpStatus.CONFLICT, exception.getStatusCode());
        assertEquals(EmploymentType.FORMAL, jobOffer.getEmploymentType());
        verify(jobOfferRepository, never()).saveAndFlush(jobOffer);
    }
}
