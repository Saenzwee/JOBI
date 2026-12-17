
package com.jobi.business;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import com.jobi.dto.request.JobOfferRequest;
import com.jobi.dto.request.JobOfferSearchRequest;
import com.jobi.dto.request.JobOfferUpdateRequest;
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

    private static final String EMAIL = "employer@example.test";
    private static final Long USER_ID = 2L;
    private static final Long EMPLOYER_ID = 20L;
    private static final Long OFFER_ID = 30L;

    private static final String TITLE = "Desarrollador de software";
    private static final String DESCRIPTION = "Desarrollo web";
    private static final String CATEGORY = "Tecnologia";
    private static final String LOCATION = "Abancay";
    private static final String MODALITY = "PRESENCIAL";
    private static final String AVAILABILITY = "Tiempo completo";

    private static final BigDecimal SALARY =
            new BigDecimal("1500.00");

    private static final LocalDate DEADLINE =
            LocalDate.now().plusDays(30);

    private JobOfferRepository jobOfferRepository;
    private EmployerProfileRepository employerProfileRepository;
    private ApplicationRepository applicationRepository;
    private UserRepository userRepository;

    private JobOfferBusiness business;
    private User employerUser;
    private EmployerProfile employer;
    private JobOffer jobOffer;

    @BeforeEach
    void setUp() {
        jobOfferRepository = mock(JobOfferRepository.class);
        employerProfileRepository =
                mock(EmployerProfileRepository.class);
        applicationRepository = mock(ApplicationRepository.class);
        userRepository = mock(UserRepository.class);

        employerUser = User.builder()
                .id(USER_ID)
                .email(EMAIL)
                .active(true)
                .roles(Set.of(
                        Role.builder()
                                .name("EMPLEADOR")
                                .build()))
                .build();

        employer = EmployerProfile.builder()
                .id(EMPLOYER_ID)
                .user(employerUser)
                .build();

        jobOffer = JobOffer.builder()
                .id(OFFER_ID)
                .employer(employer)
                .employmentType(EmploymentType.FORMAL)
                .status("ACTIVA")
                .salaryType("MENSUAL")
                .build();

        business = new JobOfferBusiness(
                jobOfferRepository,
                employerProfileRepository,
                applicationRepository,
                userRepository);
    }

    private void authenticateEmployer() {
        when(userRepository.findByEmail(EMAIL))
                .thenReturn(Optional.of(employerUser));
    }

    private void prepareCreation() {
        authenticateEmployer();

        when(employerProfileRepository.findByUserId(USER_ID))
                .thenReturn(Optional.of(employer));
    }

    private void prepareOwnedOffer() {
        authenticateEmployer();

        when(jobOfferRepository.findForUpdate(OFFER_ID))
                .thenReturn(Optional.of(jobOffer));
    }

    private void prepareSave() {
        when(jobOfferRepository.save(any(JobOffer.class)))
                .thenAnswer(invocation ->
                        invocation.getArgument(0));
    }

    private void prepareUpdate() {
        prepareOwnedOffer();

        when(jobOfferRepository.saveAndFlush(jobOffer))
                .thenReturn(jobOffer);
    }

    private JobOfferRequest createRequest(
            EmploymentType employmentType,
            String salaryType) {

        return JobOfferRequest.builder()
                .employerId(EMPLOYER_ID)
                .title(TITLE)
                .description(DESCRIPTION)
                .category(CATEGORY)
                .location(LOCATION)
                .modality(MODALITY)
                .employmentType(employmentType)
                .availability(AVAILABILITY)
                .salary(SALARY)
                .salaryType(salaryType)
                .deadline(DEADLINE)
                .build();
    }

    private JobOfferUpdateRequest updateRequest(
            String salaryType) {

        return JobOfferUpdateRequest.builder()
                .title(TITLE)
                .description(DESCRIPTION)
                .category(CATEGORY)
                .location(LOCATION)
                .modality(MODALITY)
                .availability(AVAILABILITY)
                .salary(SALARY)
                .salaryType(salaryType)
                .deadline(DEADLINE)
                .build();
    }

    private void assertOfferData(
            JobOffer result,
            EmploymentType employmentType,
            String salaryType) {

        assertSame(employer, result.getEmployer());
        assertEquals(TITLE, result.getTitle());
        assertEquals(DESCRIPTION, result.getDescription());
        assertEquals(CATEGORY, result.getCategory());
        assertEquals(LOCATION, result.getLocation());
        assertEquals(MODALITY, result.getModality());
        assertEquals(employmentType, result.getEmploymentType());
        assertEquals(AVAILABILITY, result.getAvailability());
        assertEquals(SALARY, result.getSalary());
        assertEquals(salaryType, result.getSalaryType());
        assertEquals(DEADLINE, result.getDeadline());
    }

    private void assignDifferentOwner() {
        User otherUser = User.builder()
                .id(99L)
                .build();

        EmployerProfile otherEmployer = EmployerProfile.builder()
                .id(90L)
                .user(otherUser)
                .build();

        jobOffer.setEmployer(otherEmployer);
    }

    // Creacion de ofertas laborales

    @Test
    void createFormalJobOfferSuccessfully() {
        prepareCreation();
        prepareSave();

        JobOffer result = business.createJobOffer(
                EMAIL,
                createRequest(EmploymentType.FORMAL, "MENSUAL"));

        assertOfferData(
                result,
                EmploymentType.FORMAL,
                "MENSUAL");

        verify(jobOfferRepository).save(result);
    }

    @Test
    void createInformalJobOfferSuccessfully() {
        prepareCreation();
        prepareSave();

        JobOffer result = business.createJobOffer(
                EMAIL,
                createRequest(EmploymentType.INFORMAL, "POR_DIA"));

        assertOfferData(
                result,
                EmploymentType.INFORMAL,
                "POR_DIA");

        verify(jobOfferRepository).save(result);
    }

    @Test
    void createInformalOfferWithoutSalaryType() {
        prepareCreation();
        prepareSave();

        JobOffer result = business.createJobOffer(
                EMAIL,
                createRequest(EmploymentType.INFORMAL, null));

        assertOfferData(
                result,
                EmploymentType.INFORMAL,
                null);
    }

    @Test
    void rejectInvalidInformalSalaryType() {
        prepareCreation();

        JobOfferRequest request =
                createRequest(EmploymentType.INFORMAL, "MENSUAL");

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> business.createJobOffer(EMAIL, request));

        assertEquals(
                HttpStatus.BAD_REQUEST,
                exception.getStatusCode());

        verifyNoInteractions(jobOfferRepository);
    }

    @Test
    void workerCannotCreateJobOffer() {
        employerUser.setRoles(Set.of(
                Role.builder()
                        .name("TRABAJADOR")
                        .build()));

        authenticateEmployer();

        JobOfferRequest request =
                createRequest(EmploymentType.FORMAL, "MENSUAL");

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> business.createJobOffer(EMAIL, request));

        assertEquals(
                HttpStatus.FORBIDDEN,
                exception.getStatusCode());

        verifyNoInteractions(
                employerProfileRepository,
                jobOfferRepository);
    }

    @Test
    void inactiveEmployerCannotCreateJobOffer() {
        employerUser.setActive(false);
        authenticateEmployer();

        JobOfferRequest request =
                createRequest(EmploymentType.FORMAL, "MENSUAL");

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> business.createJobOffer(EMAIL, request));

        assertEquals(
                HttpStatus.FORBIDDEN,
                exception.getStatusCode());

        verifyNoInteractions(jobOfferRepository);
    }

    @Test
    void missingUserCannotCreateJobOffer() {
        when(userRepository.findByEmail(EMAIL))
                .thenReturn(Optional.empty());

        JobOfferRequest request =
                createRequest(EmploymentType.FORMAL, "MENSUAL");

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> business.createJobOffer(EMAIL, request));

        assertEquals(
                HttpStatus.UNAUTHORIZED,
                exception.getStatusCode());

        verifyNoInteractions(jobOfferRepository);
    }

    @Test
    void employerWithoutProfileCannotCreateJobOffer() {
        authenticateEmployer();

        when(employerProfileRepository.findByUserId(USER_ID))
                .thenReturn(Optional.empty());

        JobOfferRequest request =
                createRequest(EmploymentType.FORMAL, "MENSUAL");

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> business.createJobOffer(EMAIL, request));

        assertEquals(
                HttpStatus.NOT_FOUND,
                exception.getStatusCode());

        verifyNoInteractions(jobOfferRepository);
    }

    @Test
    void employerCannotPublishForAnotherEmployer() {
        prepareCreation();

        JobOfferRequest request =
                createRequest(EmploymentType.FORMAL, "MENSUAL");

        request.setEmployerId(99L);

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> business.createJobOffer(EMAIL, request));

        assertEquals(
                HttpStatus.FORBIDDEN,
                exception.getStatusCode());

        verifyNoInteractions(jobOfferRepository);
    }

    // Cambio del tipo de empleo

    @Test
    void changeEmploymentTypeWithoutApplications() {
        prepareUpdate();
        jobOffer.setSalaryType("POR_DIA");

        when(applicationRepository.countByJobOfferId(OFFER_ID))
                .thenReturn(0L);

        JobOffer result = business.updateEmploymentType(
                EMAIL,
                OFFER_ID,
                EmploymentType.INFORMAL);

        assertSame(jobOffer, result);
        assertEquals(
                EmploymentType.INFORMAL,
                result.getEmploymentType());

        verify(jobOfferRepository).saveAndFlush(jobOffer);
    }

    @Test
    void cannotChangeEmploymentTypeAfterApplicationsExist() {
        prepareOwnedOffer();

        when(applicationRepository.countByJobOfferId(OFFER_ID))
                .thenReturn(1L);

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> business.updateEmploymentType(
                        EMAIL,
                        OFFER_ID,
                        EmploymentType.INFORMAL));

        assertEquals(
                HttpStatus.CONFLICT,
                exception.getStatusCode());

        assertEquals(
                EmploymentType.FORMAL,
                jobOffer.getEmploymentType());

        verify(jobOfferRepository, never())
                .saveAndFlush(jobOffer);
    }

    @Test
    void keepSameEmploymentTypeWithoutCheckingApplications() {
        prepareUpdate();

        JobOffer result = business.updateEmploymentType(
                EMAIL,
                OFFER_ID,
                EmploymentType.FORMAL);

        assertSame(jobOffer, result);
        assertEquals(
                EmploymentType.FORMAL,
                result.getEmploymentType());

        verifyNoInteractions(applicationRepository);
        verify(jobOfferRepository).saveAndFlush(jobOffer);
    }

    @Test
    void cannotChangeEmploymentTypeOfMissingOffer() {
        authenticateEmployer();

        when(jobOfferRepository.findForUpdate(OFFER_ID))
                .thenReturn(Optional.empty());

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> business.updateEmploymentType(
                        EMAIL,
                        OFFER_ID,
                        EmploymentType.INFORMAL));

        assertEquals(
                HttpStatus.NOT_FOUND,
                exception.getStatusCode());
    }

    @Test
    void cannotChangeEmploymentTypeOfAnotherEmployerOffer() {
        prepareOwnedOffer();
        assignDifferentOwner();

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> business.updateEmploymentType(
                        EMAIL,
                        OFFER_ID,
                        EmploymentType.INFORMAL));

        assertEquals(
                HttpStatus.FORBIDDEN,
                exception.getStatusCode());

        verifyNoInteractions(applicationRepository);

        verify(jobOfferRepository, never())
                .saveAndFlush(jobOffer);
    }

    // Actualizacion de ofertas laborales

    @Test
    void updateFormalJobOfferSuccessfully() {
        prepareUpdate();

        JobOffer result = business.updateJobOffer(
                EMAIL,
                OFFER_ID,
                updateRequest("MENSUAL"));

        assertSame(jobOffer, result);
        assertEquals(OFFER_ID, result.getId());

        assertOfferData(
                result,
                EmploymentType.FORMAL,
                "MENSUAL");

        verify(jobOfferRepository).saveAndFlush(jobOffer);
    }

    @Test
    void updateInformalJobOfferSuccessfully() {
        prepareUpdate();

        jobOffer.setEmploymentType(EmploymentType.INFORMAL);

        JobOffer result = business.updateJobOffer(
                EMAIL,
                OFFER_ID,
                updateRequest("POR_SERVICIO"));

        assertOfferData(
                result,
                EmploymentType.INFORMAL,
                "POR_SERVICIO");

        verify(jobOfferRepository).saveAndFlush(jobOffer);
    }

    @Test
    void updateInformalOfferWithoutSalaryType() {
        prepareUpdate();

        jobOffer.setEmploymentType(EmploymentType.INFORMAL);

        JobOffer result = business.updateJobOffer(
                EMAIL,
                OFFER_ID,
                updateRequest(null));

        assertOfferData(
                result,
                EmploymentType.INFORMAL,
                null);
    }

    @Test
    void rejectInvalidInformalSalaryTypeDuringUpdate() {
        prepareOwnedOffer();

        jobOffer.setEmploymentType(EmploymentType.INFORMAL);

        JobOfferUpdateRequest request = updateRequest("MENSUAL");

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> business.updateJobOffer(
                        EMAIL,
                        OFFER_ID,
                        request));

        assertEquals(
                HttpStatus.BAD_REQUEST,
                exception.getStatusCode());

        verify(jobOfferRepository, never())
                .saveAndFlush(jobOffer);
    }

    @Test
    void cannotUpdateClosedOffer() {
        prepareOwnedOffer();
        jobOffer.setStatus("CERRADA");

        JobOfferUpdateRequest request = updateRequest("MENSUAL");

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> business.updateJobOffer(
                        EMAIL,
                        OFFER_ID,
                        request));

        assertEquals(
                HttpStatus.CONFLICT,
                exception.getStatusCode());

        verify(jobOfferRepository, never())
                .saveAndFlush(jobOffer);
    }

    @Test
    void cannotUpdateAnotherEmployerOffer() {
        prepareOwnedOffer();
        assignDifferentOwner();

        JobOfferUpdateRequest request = updateRequest("MENSUAL");

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> business.updateJobOffer(
                        EMAIL,
                        OFFER_ID,
                        request));

        assertEquals(
                HttpStatus.FORBIDDEN,
                exception.getStatusCode());

        verify(jobOfferRepository, never())
                .saveAndFlush(jobOffer);
    }

    @Test
    void cannotUpdateMissingOffer() {
        authenticateEmployer();

        when(jobOfferRepository.findForUpdate(OFFER_ID))
                .thenReturn(Optional.empty());

        JobOfferUpdateRequest request = updateRequest("MENSUAL");

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> business.updateJobOffer(
                        EMAIL,
                        OFFER_ID,
                        request));

        assertEquals(
                HttpStatus.NOT_FOUND,
                exception.getStatusCode());
    }

    // Estados de ofertas laborales

    @Test
    void pauseJobOfferSuccessfully() {
        prepareUpdate();

        JobOffer result = business.updateStatus(
                EMAIL,
                OFFER_ID,
                "PAUSADA");

        assertSame(jobOffer, result);
        assertEquals("PAUSADA", result.getStatus());

        verify(jobOfferRepository).saveAndFlush(jobOffer);
    }

    @Test
    void closeJobOfferSuccessfully() {
        prepareUpdate();

        JobOffer result = business.updateStatus(
                EMAIL,
                OFFER_ID,
                "CERRADA");

        assertEquals("CERRADA", result.getStatus());

        verify(jobOfferRepository).saveAndFlush(jobOffer);
    }

    @Test
    void reopenClosedJobOfferSuccessfully() {
        prepareUpdate();
        jobOffer.setStatus("CERRADA");

        JobOffer result = business.updateStatus(
                EMAIL,
                OFFER_ID,
                "ACTIVA");

        assertEquals("ACTIVA", result.getStatus());

        verify(jobOfferRepository).saveAndFlush(jobOffer);
    }

    // Eliminacion de ofertas laborales

    @Test
    void deleteJobOfferWithoutApplications() {
        prepareOwnedOffer();

        when(applicationRepository.countByJobOfferId(OFFER_ID))
                .thenReturn(0L);

        business.deleteJobOffer(EMAIL, OFFER_ID);

        verify(jobOfferRepository).delete(jobOffer);
    }

    @Test
    void cannotDeleteJobOfferWithApplications() {
        prepareOwnedOffer();

        when(applicationRepository.countByJobOfferId(OFFER_ID))
                .thenReturn(3L);

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> business.deleteJobOffer(EMAIL, OFFER_ID));

        assertEquals(
                HttpStatus.CONFLICT,
                exception.getStatusCode());

        verify(jobOfferRepository, never()).delete(jobOffer);
    }

    // Consultas y busquedas

    @Test
    void listAllJobOffers() {
        List<JobOffer> expected = List.of(jobOffer);

        when(jobOfferRepository.findAll())
                .thenReturn(expected);

        assertSame(expected, business.listJobOffers());

        verify(jobOfferRepository).findAll();
    }

    @Test
    void listActiveJobOffers() {
        List<JobOffer> expected = List.of(jobOffer);

        when(jobOfferRepository.findByStatus("ACTIVA"))
                .thenReturn(expected);

        assertSame(expected, business.listActiveJobOffers());

        verify(jobOfferRepository).findByStatus("ACTIVA");
    }

    @Test
    void searchActiveJobOffersUsingFilters() {
        JobOfferSearchRequest request =
                JobOfferSearchRequest.builder()
                        .keyword("software")
                        .category(CATEGORY)
                        .location(LOCATION)
                        .employmentType(EmploymentType.FORMAL)
                        .minSalary(new BigDecimal("1000.00"))
                        .maxSalary(new BigDecimal("2000.00"))
                        .build();

        List<JobOffer> expected = List.of(jobOffer);

        when(jobOfferRepository.searchActive(request))
                .thenReturn(expected);

        assertSame(
                expected,
                business.searchActiveJobOffers(request));

        verify(jobOfferRepository).searchActive(request);
    }

    @Test
    void findJobOfferById() {
        when(jobOfferRepository.findById(OFFER_ID))
                .thenReturn(Optional.of(jobOffer));

        assertSame(jobOffer, business.findById(OFFER_ID));

        verify(jobOfferRepository).findById(OFFER_ID);
    }

    @Test
    void findMissingJobOfferByIdThrowsException() {
        when(jobOfferRepository.findById(OFFER_ID))
                .thenReturn(Optional.empty());

        RuntimeException exception = assertThrows(
                RuntimeException.class,
                () -> business.findById(OFFER_ID));

        assertEquals(
                "No se encontró la oferta laboral con ID: " + OFFER_ID,
                exception.getMessage());
    }

    @Test
    void findJobOffersByCategory() {
        List<JobOffer> expected = List.of(jobOffer);

        when(jobOfferRepository.findByCategoryIgnoreCase(CATEGORY))
                .thenReturn(expected);

        assertSame(
                expected,
                business.findByCategory(CATEGORY));

        verify(jobOfferRepository)
                .findByCategoryIgnoreCase(CATEGORY);
    }

    @Test
    void findJobOffersByLocation() {
        List<JobOffer> expected = List.of(jobOffer);

        when(jobOfferRepository
                .findByLocationContainingIgnoreCase(LOCATION))
                .thenReturn(expected);

        assertSame(
                expected,
                business.findByLocation(LOCATION));

        verify(jobOfferRepository)
                .findByLocationContainingIgnoreCase(LOCATION);
    }

    @Test
    void listJobOffersByEmployer() {
        List<JobOffer> expected = List.of(jobOffer);

        when(jobOfferRepository.findByEmployerId(EMPLOYER_ID))
                .thenReturn(expected);

        assertSame(
                expected,
                business.listByEmployer(EMPLOYER_ID));

        verify(jobOfferRepository)
                .findByEmployerId(EMPLOYER_ID);
    }
    @Test
    void rejectPastDeadlineWhenCreatingOffer() {
        prepareCreation();
        JobOfferRequest request = createRequest(EmploymentType.FORMAL, "MENSUAL");
        request.setDeadline(LocalDate.now().minusDays(1));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> business.createJobOffer(EMAIL, request));

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
        verifyNoInteractions(jobOfferRepository);
    }

    @Test
    void rejectChangedPastDeadlineWhenEditingOffer() {
        prepareOwnedOffer();
        jobOffer.setDeadline(LocalDate.now().plusDays(1));
        JobOfferUpdateRequest request = updateRequest("MENSUAL");
        request.setDeadline(LocalDate.now().minusDays(1));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> business.updateJobOffer(EMAIL, OFFER_ID, request));

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
        verify(jobOfferRepository, never()).saveAndFlush(any(JobOffer.class));
    }

    @Test
    void allowKeepingExistingPastDeadline() {
        prepareUpdate();
        LocalDate past = LocalDate.now().minusDays(1);
        jobOffer.setDeadline(past);
        JobOfferUpdateRequest request = updateRequest("MENSUAL");
        request.setDeadline(past);

        assertEquals(past, business.updateJobOffer(EMAIL, OFFER_ID, request).getDeadline());
        verify(jobOfferRepository).saveAndFlush(jobOffer);
    }

    @Test
    void allowCreatingOfferWithTodaysDeadline() {
        prepareCreation();
        prepareSave();
        LocalDate today = LocalDate.now();
        JobOfferRequest request = createRequest(EmploymentType.FORMAL, "MENSUAL");
        request.setDeadline(today);

        assertEquals(today, business.createJobOffer(EMAIL, request).getDeadline());
    }

    @Test
    void allowCreatingOfferWithoutDeadline() {
        prepareCreation();
        prepareSave();
        JobOfferRequest request = createRequest(EmploymentType.FORMAL, "MENSUAL");
        request.setDeadline(null);

        assertNull(business.createJobOffer(EMAIL, request).getDeadline());
    }

}
