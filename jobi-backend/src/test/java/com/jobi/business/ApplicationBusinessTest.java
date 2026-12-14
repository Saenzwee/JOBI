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
import java.util.List;
import org.springframework.dao.DataIntegrityViolationException;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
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

    private WorkerProfileRepository workerProfileRepository;
    private JobOfferRepository jobOfferRepository;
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
        workerProfileRepository =
                mock(WorkerProfileRepository.class);
        jobOfferRepository =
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


    private Application pending() {
        return Application.builder().id(40L).worker(worker)
                .jobOffer(jobOffer).status("PENDIENTE").build();
    }

    private ApplicationRequest request() {
        return ApplicationRequest.builder().jobOfferId(30L).build();
    }

    private MockMultipartFile cv() {
        MockMultipartFile file = new MockMultipartFile("cv", "resume.pdf",
                "application/pdf", new byte[] {1, 2, 3});
        when(cvStorageService.store(file)).thenReturn(
                new ApplicationCvStorageService.StoredCv("new-cv-key", "resume.pdf", 3L, "hash"));
        return file;
    }

    private void prepare(Application application) {
        when(applicationRepository.findForUpdate(40L)).thenReturn(Optional.of(application));
        when(applicationRepository.findById(40L)).thenReturn(Optional.of(application));
    }

    private void employer() {
        User user = User.builder().id(2L).active(true)
                .roles(Set.of(Role.builder().name("EMPLEADOR").build())).build();
        jobOffer.getEmployer().setUser(user);
        when(userRepository.findByEmail("employer@example.test")).thenReturn(Optional.of(user));
    }

    private void expect(HttpStatus status, org.junit.jupiter.api.function.Executable action) {
        assertEquals(status, assertThrows(ResponseStatusException.class, action).getStatusCode());
    }

    private void prepareCreation() {
        AtomicReference<Application> saved = new AtomicReference<>();
        when(applicationRepository.saveAndFlush(any(Application.class))).thenAnswer(call -> {
            Application application = call.getArgument(0);
            application.setId(40L);
            saved.set(application);
            return application;
        });
        when(applicationRepository.findById(40L)).thenAnswer(call -> Optional.of(saved.get()));
    }

    private void completeTransaction(int status, Runnable action) {
        TransactionSynchronizationManager.initSynchronization();
        try {
            action.run();
            TransactionSynchronizationManager.getSynchronizations()
                    .forEach(sync -> sync.afterCompletion(status));
        } finally {
            TransactionSynchronizationManager.clearSynchronization();
        }
    }

    @Test
    void missingUser() {
        when(userRepository.findByEmail(WORKER_EMAIL)).thenReturn(Optional.empty());
        expect(HttpStatus.UNAUTHORIZED, () -> business.listMyApplications(WORKER_EMAIL));
    }

    @Test
    void inactiveUser() {
        worker.getUser().setActive(false);
        expect(HttpStatus.FORBIDDEN, () -> business.listMyApplications(WORKER_EMAIL));
    }

    @Test
    void wrongRole() {
        worker.getUser().setRoles(Set.of(Role.builder().name("EMPLEADOR").build()));
        expect(HttpStatus.FORBIDDEN, () -> business.listMyApplications(WORKER_EMAIL));
    }

    @Test
    void missingProfile() {
        when(workerProfileRepository.findByUserId(1L)).thenReturn(Optional.empty());
        expect(HttpStatus.NOT_FOUND, () -> business.listMyApplications(WORKER_EMAIL));
    }

    @Test
    void missingOffer() {
        when(jobOfferRepository.findForUpdate(30L)).thenReturn(Optional.empty());
        expect(HttpStatus.NOT_FOUND, () -> business.createApplication(WORKER_EMAIL, request(), null));
    }

    @Test
    void unclassifiedOffer() {
        jobOffer.setEmploymentType(null);
        expect(HttpStatus.CONFLICT, () -> business.createApplication(WORKER_EMAIL, request(), null));
    }

    @Test
    void emptyFormalCv() {
        expect(HttpStatus.BAD_REQUEST, () -> business.createApplication(WORKER_EMAIL, request(), new MockMultipartFile("cv", new byte[0])));
    }

    @Test
    void inactiveOffer() {
        jobOffer.setEmploymentType(EmploymentType.INFORMAL);
        jobOffer.setStatus("PAUSADA");
        expect(HttpStatus.CONFLICT, () -> business.createApplication(WORKER_EMAIL, request(), null));
    }

    @Test
    void ownOffer() {
        jobOffer.setEmploymentType(EmploymentType.INFORMAL);
        jobOffer.getEmployer().setUser(worker.getUser());
        expect(HttpStatus.CONFLICT, () -> business.createApplication(WORKER_EMAIL, request(), null));
    }

    @Test
    void duplicateApplication() {
        jobOffer.setEmploymentType(EmploymentType.INFORMAL);
        when(applicationRepository.existsByWorkerIdAndJobOfferId(10L, 30L)).thenReturn(true);
        expect(HttpStatus.CONFLICT, () -> business.createApplication(WORKER_EMAIL, request(), null));
    }

    @Test
    void missingDownload() {
        expect(HttpStatus.NOT_FOUND, () -> business.downloadCv(WORKER_EMAIL, 40L));
    }

    @Test
    void missingCv() {
        prepare(pending());
        expect(HttpStatus.NOT_FOUND, () -> business.downloadCv(WORKER_EMAIL, 40L));
    }

    @Test
    void missingApplication() {
        expect(HttpStatus.NOT_FOUND, () -> business.findById(40L));
    }

    @Test
    void missingOwnedApplication() {
        expect(HttpStatus.NOT_FOUND, () -> business.findMyApplication(WORKER_EMAIL, 40L));
    }

    @Test
    void missingCancellation() {
        expect(HttpStatus.NOT_FOUND, () -> business.cancelMyApplication(WORKER_EMAIL, 40L));
    }

    @Test
    void foreignCancellation() {
        Application a = pending();
        a.setWorker(WorkerProfile.builder().id(99L).build());
        prepare(a);
        expect(HttpStatus.NOT_FOUND, () -> business.cancelMyApplication(WORKER_EMAIL, 40L));
    }

    @Test
    void acceptedCancellation() {
        Application a = pending();
        a.setStatus("ACEPTADA");
        prepare(a);
        expect(HttpStatus.CONFLICT, () -> business.cancelMyApplication(WORKER_EMAIL, 40L));
    }

    @Test
    void missingReplacement() {
        expect(HttpStatus.NOT_FOUND, () -> business.replaceMyApplicationCv(WORKER_EMAIL, 40L, cv()));
    }

    @Test
    void foreignReplacement() {
        Application a = pending();
        a.setWorker(WorkerProfile.builder().id(99L).build());
        prepare(a);
        expect(HttpStatus.NOT_FOUND, () -> business.replaceMyApplicationCv(WORKER_EMAIL, 40L, cv()));
    }

    @Test
    void informalReplacement() {
        jobOffer.setEmploymentType(EmploymentType.INFORMAL);
        prepare(pending());
        expect(HttpStatus.CONFLICT, () -> business.replaceMyApplicationCv(WORKER_EMAIL, 40L, cv()));
    }

    @Test
    void workerCannotSelect() {
        expect(HttpStatus.FORBIDDEN, () -> business.updateStatus(WORKER_EMAIL, 40L, "ACEPTADA"));
    }

    @Test
    void missingSelection() {
        employer();
        expect(HttpStatus.NOT_FOUND, () -> business.updateStatus("employer@example.test", 40L, "ACEPTADA"));
    }

    @Test
    void invalidSelection() {
        employer();
        prepare(pending());
        expect(HttpStatus.BAD_REQUEST, () -> business.updateStatus("employer@example.test", 40L, "INVALIDA"));
    }

    @Test
    void closedOfferSelection() {
        employer();
        prepare(pending());
        jobOffer.setStatus("CERRADA");
        expect(HttpStatus.CONFLICT, () -> business.updateStatus("employer@example.test", 40L, "ACEPTADA"));
    }

    @Test
    void previousSelection() {
        employer();
        Application a = pending();
        a.setStatus("ACEPTADA");
        prepare(a);
        expect(HttpStatus.CONFLICT, () -> business.updateStatus("employer@example.test", 40L, "RECHAZADA"));
    }

    @Test
    void missingAuthorizedOffer() {
        employer();
        expect(HttpStatus.NOT_FOUND, () -> business.listByAuthorizedJobOffer("employer@example.test", 30L));
    }

    @Test
    void workerCannotListOffer() {
        when(jobOfferRepository.findById(30L)).thenReturn(Optional.of(jobOffer));
        expect(HttpStatus.FORBIDDEN, () -> business.listByAuthorizedJobOffer(WORKER_EMAIL, 30L));
    }

    @Test
    void foreignEmployerCannotList() {
        employer();
        jobOffer.getEmployer().setUser(User.builder().id(99L).build());
        when(jobOfferRepository.findById(30L)).thenReturn(Optional.of(jobOffer));
        expect(HttpStatus.FORBIDDEN, () -> business.listByAuthorizedJobOffer("employer@example.test", 30L));
    }

    @Test
    void all() {
        List<Application> expected = List.of(pending());
        when(applicationRepository.findAll()).thenReturn(expected);
        assertEquals(expected, business.listApplications());
    }

    @Test
    void byWorker() {
        List<Application> expected = List.of(pending());
        when(applicationRepository.findByWorkerId(10L)).thenReturn(expected);
        assertEquals(expected, business.listByWorker(10L));
    }

    @Test
    void byOffer() {
        List<Application> expected = List.of(pending());
        when(applicationRepository.findByJobOfferId(30L)).thenReturn(expected);
        assertEquals(expected, business.listByJobOffer(30L));
    }

    @Test
    void byStatus() {
        List<Application> expected = List.of(pending());
        when(applicationRepository.findByStatus("PENDIENTE")).thenReturn(expected);
        assertEquals(expected, business.listByStatus("PENDIENTE"));
    }

    @Test
    void myList() {
        List<Application> expected = List.of(pending());
        when(applicationRepository.findByWorkerIdOrderByApplicationDateDesc(10L)).thenReturn(expected);
        assertEquals(expected, business.listMyApplications(WORKER_EMAIL));
    }

    @Test
    void myApplication() {
        Application a = pending();
        when(applicationRepository.findByIdAndWorkerId(40L, 10L)).thenReturn(Optional.of(a));
        assertSame(a, business.findMyApplication(WORKER_EMAIL, 40L));
    }

    @Test
    void authorizedListEMPLEADOR() {
        employer();
        when(jobOfferRepository.findById(30L)).thenReturn(Optional.of(jobOffer));
        List<Application> expected = List.of(pending());
        when(applicationRepository.findByJobOfferId(30L)).thenReturn(expected);
        assertEquals(expected, business.listByAuthorizedJobOffer("employer@example.test", 30L));
    }

    @Test
    void authorizedListADMIN() {
        employer();
        worker.getUser().setRoles(Set.of(Role.builder().name("ADMIN").build()));
        when(jobOfferRepository.findById(30L)).thenReturn(Optional.of(jobOffer));
        List<Application> expected = List.of(pending());
        when(applicationRepository.findByJobOfferId(30L)).thenReturn(expected);
        assertEquals(expected, business.listByAuthorizedJobOffer(WORKER_EMAIL, 30L));
    }

    @Test
    void selectionACEPTADA() {
        employer();
        Application a = pending();
        prepare(a);
        assertEquals("ACEPTADA", business.updateStatus("employer@example.test", 40L, "ACEPTADA").getStatus());
        verify(applicationRepository).saveAndFlush(a);
    }

    @Test
    void selectionRECHAZADA() {
        employer();
        Application a = pending();
        prepare(a);
        assertEquals("RECHAZADA", business.updateStatus("employer@example.test", 40L, "RECHAZADA").getStatus());
        verify(applicationRepository).saveAndFlush(a);
    }

    @Test
    void normalizeFields() {
        jobOffer.setEmploymentType(EmploymentType.INFORMAL);
        prepareCreation();
        ApplicationRequest r = ApplicationRequest.builder().jobOfferId(30L).message("  Hola  ").skills(" Java ").experience("  ").availability(" Hoy ").build();
        Application a = business.createApplication(WORKER_EMAIL, r, new MockMultipartFile("cv", new byte[0]));
        assertEquals("Hola", a.getMessage());
        assertEquals("Java", a.getSkillsSnapshot());
        assertNull(a.getExperienceSnapshot());
        assertEquals("Hoy", a.getAvailabilitySnapshot());
    }

    @Test
    void persistenceConflictTrue() {
        MockMultipartFile file = cv();
        when(applicationRepository.saveAndFlush(any(Application.class))).thenThrow(new DataIntegrityViolationException("conflict"));
        expect(HttpStatus.CONFLICT, () -> business.createApplication(WORKER_EMAIL, request(), file));
        verify(cvStorageService).delete("new-cv-key");
    }

    @Test
    void persistenceConflictFalse() {
        MockMultipartFile file = null;
        jobOffer.setEmploymentType(EmploymentType.INFORMAL);
        when(applicationRepository.saveAndFlush(any(Application.class))).thenThrow(new DataIntegrityViolationException("conflict"));
        expect(HttpStatus.CONFLICT, () -> business.createApplication(WORKER_EMAIL, request(), file));
    }

    @Test
    void cleanupPreservesFailure() {
        MockMultipartFile file = cv();
        IllegalStateException failure = new IllegalStateException("persistence");
        IllegalStateException cleanup = new IllegalStateException("cleanup");
        when(applicationRepository.saveAndFlush(any(Application.class))).thenThrow(failure);
        doThrow(cleanup).when(cvStorageService).delete("new-cv-key");
        assertSame(failure, assertThrows(IllegalStateException.class, () -> business.createApplication(WORKER_EMAIL, request(), file)));
        assertArrayEquals(new Throwable[] {cleanup}, failure.getSuppressed());
    }

    @Test
    void creationCOMMITTED() {
        MockMultipartFile file = cv();
        prepareCreation();
        completeTransaction(TransactionSynchronization.STATUS_COMMITTED, () -> business.createApplication(WORKER_EMAIL, request(), file));
        verify(cvStorageService, never()).delete("new-cv-key");
    }

    @Test
    void creationROLLED_BACK() {
        MockMultipartFile file = cv();
        prepareCreation();
        completeTransaction(TransactionSynchronization.STATUS_ROLLED_BACK, () -> business.createApplication(WORKER_EMAIL, request(), file));
        verify(cvStorageService).delete("new-cv-key");
    }

    @Test
    void rollbackCleanupFailure() {
        MockMultipartFile file = cv();
        prepareCreation();
        doThrow(new IllegalStateException("cleanup")).when(cvStorageService).delete("new-cv-key");
        completeTransaction(TransactionSynchronization.STATUS_ROLLED_BACK, () -> business.createApplication(WORKER_EMAIL, request(), file));
        verify(cvStorageService).delete("new-cv-key");
    }

    @Test
    void cancelWithoutCv() {
        Application a = pending();
        prepare(a);
        assertEquals("CANCELADA", business.cancelMyApplication(WORKER_EMAIL, 40L).getStatus());
        verify(applicationRepository).saveAndFlush(a);
    }

    @Test
    void cancelrollback() {
        Application a = applicationWithCv("old-cv-key", new byte[] {1});
        a.setStatus("PENDIENTE");
        prepare(a);
        completeTransaction(TransactionSynchronization.STATUS_ROLLED_BACK, () -> business.cancelMyApplication(WORKER_EMAIL, 40L));
        assertEquals("CANCELADA", a.getStatus());
        assertNull(a.getCvDocument());
        verify(cvStorageService, never()).delete("old-cv-key");
    }

    @Test
    void cancelnoSync() {
        Application a = applicationWithCv("old-cv-key", new byte[] {1});
        a.setStatus("PENDIENTE");
        prepare(a);
        business.cancelMyApplication(WORKER_EMAIL, 40L);
        assertEquals("CANCELADA", a.getStatus());
        assertNull(a.getCvDocument());
        verify(cvStorageService, never()).delete("old-cv-key");
    }

    @Test
    void cancelcleanupFailure() {
        Application a = applicationWithCv("old-cv-key", new byte[] {1});
        a.setStatus("PENDIENTE");
        prepare(a);
        doThrow(new IllegalStateException("cleanup")).when(cvStorageService).delete("old-cv-key");
        completeTransaction(TransactionSynchronization.STATUS_COMMITTED, () -> business.cancelMyApplication(WORKER_EMAIL, 40L));
        assertEquals("CANCELADA", a.getStatus());
        assertNull(a.getCvDocument());
        verify(cvStorageService).delete("old-cv-key");
    }

    @Test
    void replaceMissingDocument() {
        Application a = pending();
        prepare(a);
        MockMultipartFile file = cv();
        completeTransaction(TransactionSynchronization.STATUS_COMMITTED, () -> business.replaceMyApplicationCv(WORKER_EMAIL, 40L, file));
        assertNotNull(a.getCvDocument());
        assertEquals("new-cv-key", a.getCvDocument().getStorageKey());
        verify(cvStorageService, never()).delete("new-cv-key");
    }

    @Test
    void replaceWithoutSynchronization() {
        Application a = pending();
        prepare(a);
        assertNotNull(business.replaceMyApplicationCv(WORKER_EMAIL, 40L, cv()).getCvDocument());
        verify(cvStorageService, never()).delete("new-cv-key");
    }

    @Test
    void replacePersistenceFailure() {
        prepare(pending());
        MockMultipartFile file = cv();
        IllegalStateException failure = new IllegalStateException("persistence");
        when(cvDocumentRepository.saveAndFlush(any(ApplicationCvDocument.class))).thenThrow(failure);
        assertSame(failure, assertThrows(IllegalStateException.class, () -> business.replaceMyApplicationCv(WORKER_EMAIL, 40L, file)));
        verify(cvStorageService).delete("new-cv-key");
    }
}
