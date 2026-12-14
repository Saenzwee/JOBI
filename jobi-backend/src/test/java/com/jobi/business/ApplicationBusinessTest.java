package com.jobi.business;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.concurrent.atomic.AtomicReference;
import java.util.Optional;
import java.util.Set;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.server.ResponseStatusException;

import com.jobi.dto.request.ApplicationRequest;
import com.jobi.entity.Application;
import com.jobi.entity.ApplicationCvDocument;
import com.jobi.entity.EmploymentType;
import com.jobi.entity.EmployerProfile;
import com.jobi.entity.JobOffer;
import com.jobi.entity.Role;
import com.jobi.entity.User;
import com.jobi.entity.WorkerProfile;
import com.jobi.repository.ApplicationCvDocumentRepository;
import com.jobi.repository.ApplicationRepository;
import com.jobi.repository.JobOfferRepository;
import com.jobi.repository.UserRepository;
import com.jobi.repository.WorkerProfileRepository;
import com.jobi.service.ApplicationCvStorageService;

class ApplicationBusinessTest {

    private static final String WORKER_EMAIL = "worker@example.test";

    private ApplicationRepository applicationRepository;
    private ApplicationCvDocumentRepository cvDocumentRepository;
    private ApplicationCvStorageService cvStorageService;
    private UserRepository userRepository;
    private ApplicationBusiness business;
    private WorkerProfile worker;
    private JobOffer jobOffer;

    @BeforeEach
    void setUp() {
        applicationRepository = mock(ApplicationRepository.class);
        cvDocumentRepository = mock(ApplicationCvDocumentRepository.class);
        WorkerProfileRepository workerProfileRepository =
                mock(WorkerProfileRepository.class);
        JobOfferRepository jobOfferRepository =
                mock(JobOfferRepository.class);
        userRepository = mock(UserRepository.class);
        cvStorageService = mock(ApplicationCvStorageService.class);

        User workerUser = User.builder()
                .id(1L)
                .email(WORKER_EMAIL)
                .active(true)
                .roles(Set.of(Role.builder().name("TRABAJADOR").build()))
                .build();
        worker = WorkerProfile.builder()
                .id(10L)
                .user(workerUser)
                .build();
        User employerUser = User.builder().id(2L).active(true).build();
        EmployerProfile employer = EmployerProfile.builder()
                .id(20L)
                .user(employerUser)
                .build();
        jobOffer = JobOffer.builder()
                .id(30L)
                .employer(employer)
                .employmentType(EmploymentType.FORMAL)
                .status("ACTIVA")
                .build();

        when(userRepository.findByEmail(WORKER_EMAIL))
                .thenReturn(Optional.of(workerUser));
        when(workerProfileRepository.findByUserId(1L))
                .thenReturn(Optional.of(worker));
        when(jobOfferRepository.findForUpdate(30L))
                .thenReturn(Optional.of(jobOffer));
        when(applicationRepository.existsByWorkerIdAndJobOfferId(10L, 30L))
                .thenReturn(false);

        business = new ApplicationBusiness(
                applicationRepository,
                cvDocumentRepository,
                workerProfileRepository,
                jobOfferRepository,
                userRepository,
                cvStorageService);
    }

    @Test
    void formalApplicationRequiresCvBeforeStorageOrPersistence() {
        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> business.createApplication(
                        WORKER_EMAIL,
                        ApplicationRequest.builder()
                                .jobOfferId(30L)
                                .build(),
                        null));

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
        verify(cvStorageService, never()).store(null);
        verify(applicationRepository, never()).saveAndFlush(
                org.mockito.ArgumentMatchers.any(Application.class));
    }

    @Test
    void informalApplicationRejectsAnAttachedCv() {
        jobOffer.setEmploymentType(EmploymentType.INFORMAL);
        MockMultipartFile file = new MockMultipartFile(
                "cv",
                "resume.pdf",
                "application/pdf",
                "%PDF".getBytes());

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> business.createApplication(
                        WORKER_EMAIL,
                        ApplicationRequest.builder()
                                .jobOfferId(30L)
                                .build(),
                        file));

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
        verify(cvStorageService, never()).store(file);
        verify(applicationRepository, never()).saveAndFlush(
                org.mockito.ArgumentMatchers.any(Application.class));
    }

    @Test
    void formalApplicationStoresAndRelatesCv() {
        MockMultipartFile file = new MockMultipartFile(
                "cv",
                "resume.pdf",
                "application/pdf",
                new byte[] { 1, 2, 3 });
        when(cvStorageService.store(file)).thenReturn(
                new ApplicationCvStorageService.StoredCv(
                        "new-cv-key",
                        "resume.pdf",
                        3,
                        "sha256"));

        AtomicReference<Application> created = new AtomicReference<>();
        when(applicationRepository.saveAndFlush(
                org.mockito.ArgumentMatchers.any(Application.class)))
                .thenAnswer(invocation -> {
                    Application application = invocation.getArgument(0);
                    application.setId(41L);
                    created.set(application);
                    return application;
                });
        when(cvDocumentRepository.saveAndFlush(
                org.mockito.ArgumentMatchers.any(ApplicationCvDocument.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
        when(applicationRepository.findById(41L))
                .thenAnswer(invocation -> Optional.of(created.get()));

        Application result = business.createApplication(
                WORKER_EMAIL,
                ApplicationRequest.builder().jobOfferId(30L).build(),
                file);

        assertEquals("new-cv-key", result.getCvDocument().getStorageKey());
        assertEquals("resume.pdf", result.getCvDocument().getOriginalFilename());
        verify(cvDocumentRepository).saveAndFlush(result.getCvDocument());
    }

    @Test
    void informalApplicationCanBeCreatedWithoutCv() {
        jobOffer.setEmploymentType(EmploymentType.INFORMAL);
        AtomicReference<Application> created = new AtomicReference<>();
        when(applicationRepository.saveAndFlush(
                org.mockito.ArgumentMatchers.any(Application.class)))
                .thenAnswer(invocation -> {
                    Application application = invocation.getArgument(0);
                    application.setId(42L);
                    created.set(application);
                    return application;
                });
        when(applicationRepository.findById(42L))
                .thenAnswer(invocation -> Optional.of(created.get()));

        Application result = business.createApplication(
                WORKER_EMAIL,
                ApplicationRequest.builder().jobOfferId(30L).build(),
                null);

        assertNull(result.getCvDocument());
        verify(cvStorageService, never()).store(null);
    }

    @Test
    void unrelatedWorkerCannotDownloadAnApplicationCv() {
        User outsider = User.builder()
                .id(99L)
                .email("outsider@example.test")
                .active(true)
                .roles(Set.of(Role.builder().name("TRABAJADOR").build()))
                .build();
        Application application = Application.builder()
                .id(40L)
                .worker(worker)
                .jobOffer(jobOffer)
                .build();
        when(applicationRepository.findById(40L))
                .thenReturn(Optional.of(application));
        when(userRepository.findByEmail("outsider@example.test"))
                .thenReturn(Optional.of(outsider));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> business.downloadCv(
                        "outsider@example.test",
                        40L));

        assertEquals(HttpStatus.FORBIDDEN, exception.getStatusCode());
    }

    @Test
    void applicantCanDownloadTheirOwnCv() {
        byte[] content = { 1, 2, 3 };
        Application application = applicationWithCv("worker-cv-key", content);
        when(applicationRepository.findById(40L))
                .thenReturn(Optional.of(application));
        when(cvStorageService.readVerified(
                "worker-cv-key",
                content.length,
                "unused-in-this-test"))
                .thenReturn(content);

        var result = business.downloadCv(WORKER_EMAIL, 40L);

        assertArrayEquals(content, result.content());
        assertEquals("resume.pdf", result.filename());
    }

    @Test
    void responsibleEmployerCanDownloadApplicantCv() {
        User employerUser = User.builder()
                .id(2L)
                .email("employer@example.test")
                .active(true)
                .roles(Set.of(Role.builder().name("EMPLEADOR").build()))
                .build();
        jobOffer.getEmployer().setUser(employerUser);
        byte[] content = { 4, 5, 6 };
        Application application = applicationWithCv("employer-cv-key", content);
        when(userRepository.findByEmail("employer@example.test"))
                .thenReturn(Optional.of(employerUser));
        when(applicationRepository.findById(40L))
                .thenReturn(Optional.of(application));
        when(cvStorageService.readVerified(
                "employer-cv-key",
                content.length,
                "unused-in-this-test"))
                .thenReturn(content);

        var result = business.downloadCv("employer@example.test", 40L);

        assertArrayEquals(content, result.content());
    }

    @Test
    void unrelatedEmployerCannotDownloadApplicantCv() {
        User outsider = User.builder()
                .id(99L)
                .email("outsider-employer@example.test")
                .active(true)
                .roles(Set.of(Role.builder().name("EMPLEADOR").build()))
                .build();
        Application application = applicationWithCv("private-cv-key", new byte[] { 1 });
        when(userRepository.findByEmail(outsider.getEmail()))
                .thenReturn(Optional.of(outsider));
        when(applicationRepository.findById(40L))
                .thenReturn(Optional.of(application));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> business.downloadCv(outsider.getEmail(), 40L));

        assertEquals(HttpStatus.FORBIDDEN, exception.getStatusCode());
        verify(cvStorageService, never()).readVerified(
                "private-cv-key",
                1L,
                "unused-in-this-test");
    }

    @Test
    void workerCanReplaceCvWhileApplicationIsPending() {
        Application application = applicationWithCv(
                "old-cv-key",
                new byte[] { 1, 2 });
        application.setStatus("PENDIENTE");
        when(applicationRepository.findForUpdate(40L))
                .thenReturn(Optional.of(application));
        MockMultipartFile file = new MockMultipartFile(
                "cv",
                "updated-resume.pdf",
                "application/pdf",
                new byte[] { 3, 4, 5 });
        when(cvStorageService.store(file)).thenReturn(
                new ApplicationCvStorageService.StoredCv(
                        "new-cv-key",
                        "updated-resume.pdf",
                        3,
                        "new-sha256"));

        TransactionSynchronizationManager.initSynchronization();
        try {
            Application result = business.replaceMyApplicationCv(
                    WORKER_EMAIL,
                    40L,
                    file);

            assertEquals("new-cv-key", result.getCvDocument().getStorageKey());
            assertEquals(
                    "updated-resume.pdf",
                    result.getCvDocument().getOriginalFilename());
            verify(cvDocumentRepository).saveAndFlush(result.getCvDocument());
            verify(cvStorageService, never()).delete("old-cv-key");

            for (TransactionSynchronization synchronization
                    : TransactionSynchronizationManager.getSynchronizations()) {
                synchronization.afterCompletion(
                        TransactionSynchronization.STATUS_COMMITTED);
            }

            verify(cvStorageService).delete("old-cv-key");
            verify(cvStorageService, never()).delete("new-cv-key");
        } finally {
            TransactionSynchronizationManager.clearSynchronization();
        }
    }

    @Test
    void replacementRollbackRemovesOnlyTheNewCvFile() {
        Application application = applicationWithCv(
                "old-cv-key",
                new byte[] { 1, 2 });
        application.setStatus("PENDIENTE");
        when(applicationRepository.findForUpdate(40L))
                .thenReturn(Optional.of(application));
        MockMultipartFile file = new MockMultipartFile(
                "cv",
                "updated-resume.pdf",
                "application/pdf",
                new byte[] { 3, 4, 5 });
        when(cvStorageService.store(file)).thenReturn(
                new ApplicationCvStorageService.StoredCv(
                        "new-cv-key",
                        "updated-resume.pdf",
                        3,
                        "new-sha256"));

        TransactionSynchronizationManager.initSynchronization();
        try {
            business.replaceMyApplicationCv(WORKER_EMAIL, 40L, file);
            for (TransactionSynchronization synchronization
                    : TransactionSynchronizationManager.getSynchronizations()) {
                synchronization.afterCompletion(
                        TransactionSynchronization.STATUS_ROLLED_BACK);
            }

            verify(cvStorageService).delete("new-cv-key");
            verify(cvStorageService, never()).delete("old-cv-key");
        } finally {
            TransactionSynchronizationManager.clearSynchronization();
        }
    }

    @Test
    void workerCannotReplaceCvAfterApplicationLeavesPendingState() {
        Application application = applicationWithCv(
                "old-cv-key",
                new byte[] { 1, 2 });
        application.setStatus("ACEPTADA");
        when(applicationRepository.findForUpdate(40L))
                .thenReturn(Optional.of(application));
        MockMultipartFile file = new MockMultipartFile(
                "cv",
                "updated-resume.pdf",
                "application/pdf",
                new byte[] { 3, 4, 5 });

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> business.replaceMyApplicationCv(
                        WORKER_EMAIL,
                        40L,
                        file));

        assertEquals(HttpStatus.CONFLICT, exception.getStatusCode());
        verify(cvStorageService, never()).store(file);
    }

    @Test
    void adminCannotChangeAnEmployersHiringDecision() {
        User administrator = User.builder()
                .id(99L)
                .email("admin@example.test")
                .active(true)
                .roles(Set.of(
                        Role.builder().name("ADMIN").build(),
                        Role.builder().name("EMPLEADOR").build()))
                .build();
        Application application = Application.builder()
                .id(40L)
                .worker(worker)
                .jobOffer(jobOffer)
                .status("PENDIENTE")
                .build();
        when(userRepository.findByEmail(administrator.getEmail()))
                .thenReturn(Optional.of(administrator));
        when(applicationRepository.findForUpdate(40L))
                .thenReturn(Optional.of(application));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> business.updateStatus(
                        administrator.getEmail(),
                        40L,
                        "ACEPTADA"));

        assertEquals(HttpStatus.FORBIDDEN, exception.getStatusCode());
    }

    @Test
    void cancellingApplicationRemovesCvAfterCommit() {
        Application application = applicationWithCv(
                "cancelled-cv-key",
                new byte[] { 1, 2 });
        application.setStatus("PENDIENTE");
        when(applicationRepository.findForUpdate(40L))
                .thenReturn(Optional.of(application));
        when(applicationRepository.findById(40L))
                .thenReturn(Optional.of(application));

        TransactionSynchronizationManager.initSynchronization();
        try {
            Application result = business.cancelMyApplication(
                    WORKER_EMAIL,
                    40L);

            assertEquals("CANCELADA", result.getStatus());
            assertNull(result.getCvDocument());
            verify(cvDocumentRepository).delete(
                    org.mockito.ArgumentMatchers.any(ApplicationCvDocument.class));
            verify(cvStorageService, never()).delete("cancelled-cv-key");

            for (TransactionSynchronization synchronization
                    : TransactionSynchronizationManager.getSynchronizations()) {
                synchronization.afterCompletion(
                        TransactionSynchronization.STATUS_COMMITTED);
            }

            verify(cvStorageService).delete("cancelled-cv-key");
        } finally {
            TransactionSynchronizationManager.clearSynchronization();
        }
    }

    private Application applicationWithCv(String storageKey, byte[] content) {
        Application application = Application.builder()
                .id(40L)
                .worker(worker)
                .jobOffer(jobOffer)
                .build();
        application.setCvDocument(ApplicationCvDocument.builder()
                .application(application)
                .storageKey(storageKey)
                .originalFilename("resume.pdf")
                .mediaType("application/pdf")
                .sizeBytes(content.length)
                .sha256("unused-in-this-test")
                .build());
        return application;
    }

}
