package com.jobi.business;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import com.jobi.dto.response.ApplicationCvDownload;
import com.jobi.dto.request.ApplicationRequest;
import com.jobi.entity.ApplicationCvDocument;
import com.jobi.entity.EmploymentType;
import com.jobi.entity.JobOffer;
import com.jobi.entity.WorkerProfile;
import com.jobi.entity.Application;
import com.jobi.entity.User;
import com.jobi.repository.JobOfferRepository;
import com.jobi.repository.WorkerProfileRepository;
import com.jobi.repository.ApplicationRepository;
import com.jobi.repository.ApplicationCvDocumentRepository;
import com.jobi.repository.UserRepository;
import com.jobi.service.ApplicationCvStorageService;
import com.jobi.service.ApplicationCvStorageService.StoredCv;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class ApplicationBusiness {

    private static final Logger LOGGER =
            LoggerFactory.getLogger(ApplicationBusiness.class);

    private final ApplicationRepository applicationRepository;
    private final ApplicationCvDocumentRepository cvDocumentRepository;
    private final WorkerProfileRepository workerProfileRepository;
    private final JobOfferRepository jobOfferRepository;
    private final UserRepository userRepository;
    private final ApplicationCvStorageService cvStorageService;

    private User getAuthenticatedUser(String email) {

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "No se encontró el usuario autenticado"));

        if (!Boolean.TRUE.equals(user.getActive())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "La cuenta del usuario no está activa");
        }

        return user;
    }

    private boolean hasRole(User user, String roleName) {

        return user.getRoles()
                .stream()
                .anyMatch(role -> roleName.equals(role.getName()));
    }

    private WorkerProfile getAuthenticatedWorker(
            String email) {

        User user = getAuthenticatedUser(email);

        if (!hasRole(user, "TRABAJADOR")) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "El usuario no tiene el rol de trabajador");
        }

        return workerProfileRepository
                .findByUserId(user.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Debes completar tu perfil profesional"));
    }

    private JobOffer getJobOffer(Long jobOfferId) {

        return jobOfferRepository.findById(jobOfferId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "No se encontró la oferta laboral"));
    }

    private void validateJobOfferOwnership(
            User user,
            JobOffer jobOffer) {

        if (hasRole(user, "ADMIN")) {
            return;
        }

        if (!hasRole(user, "EMPLEADOR")) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "No tienes permiso para gestionar esta oferta laboral");
        }

        Long ownerId = jobOffer.getEmployer()
                .getUser()
                .getId();

        if (!ownerId.equals(user.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "No eres propietario de esta oferta laboral");
        }
    }

    @Transactional
    public Application createApplication(
            String email,
            ApplicationRequest request,
            MultipartFile cvFile) {

        WorkerProfile worker =
                getAuthenticatedWorker(email);

        JobOffer jobOffer = jobOfferRepository
                .findForUpdate(request.getJobOfferId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "No se encontró la oferta laboral"));

        EmploymentType employmentType = jobOffer.getEmploymentType();
        if (employmentType == null) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Esta oferta está pendiente de clasificación y no admite nuevas postulaciones");
        }

        if (employmentType == EmploymentType.FORMAL
                && (cvFile == null || cvFile.isEmpty())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Debes adjuntar tu CV en formato PDF para postular a un empleo formal");
        }

        if (employmentType == EmploymentType.INFORMAL
                && cvFile != null
                && !cvFile.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "No se debe adjuntar un CV para empleos informales");
        }

        if (!"ACTIVA".equalsIgnoreCase(jobOffer.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "No puedes postularte a una oferta laboral que no está activa");
        }

        if (jobOffer.getEmployer().getUser().getId()
                .equals(worker.getUser().getId())) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "No puedes postularte a tu propia oferta laboral");
        }

        if (applicationRepository.existsByWorkerIdAndJobOfferId(
                worker.getId(),
                jobOffer.getId())) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Ya te has postulado a esta oferta laboral");
        }

        String message = request.getMessage() == null
                ? null
                : request.getMessage().trim();

        Application application = Application.builder()
                .worker(worker)
                .jobOffer(jobOffer)
                .message(message)
                .skillsSnapshot(trimToNull(request.getSkills()))
                .experienceSnapshot(trimToNull(request.getExperience()))
                .availabilitySnapshot(trimToNull(request.getAvailability()))
                .status("PENDIENTE")
                .build();

        StoredCv storedCv = employmentType == EmploymentType.FORMAL
                ? cvStorageService.store(cvFile)
                : null;

        try {
            Application savedApplication = applicationRepository
                    .saveAndFlush(application);

            if (storedCv != null) {
                ApplicationCvDocument document =
                        ApplicationCvDocument.builder()
                                .application(savedApplication)
                                .storageKey(storedCv.storageKey())
                                .originalFilename(
                                        storedCv.originalFilename())
                                .mediaType(storedCv.mediaType())
                                .sizeBytes(storedCv.sizeBytes())
                                .sha256(storedCv.sha256())
                                .build();
                cvDocumentRepository.saveAndFlush(document);
                savedApplication.setCvDocument(document);
                scheduleRollbackCleanup(storedCv.storageKey());
            }

            return findById(savedApplication.getId());
        } catch (DataIntegrityViolationException exception) {
            deleteStoredCvAfterFailure(storedCv, exception);
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "No se pudo registrar la postulación por un conflicto de datos");
        } catch (RuntimeException exception) {
            deleteStoredCvAfterFailure(storedCv, exception);
            throw exception;
        }
    }

    @Transactional(readOnly = true)
    public ApplicationCvDownload downloadCv(
            String email,
            Long applicationId) {

        User user = getAuthenticatedUser(email);
        Application application = applicationRepository
                .findById(applicationId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "No se encontró la postulación"));

        boolean isWorker = hasRole(user, "TRABAJADOR")
                && application.getWorker().getUser().getId()
                        .equals(user.getId());
        boolean isResponsibleEmployer = hasRole(user, "EMPLEADOR")
                && application.getJobOffer().getEmployer()
                        .getUser().getId().equals(user.getId());

        if (!isWorker && !isResponsibleEmployer) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "No tienes permiso para descargar este CV");
        }

        ApplicationCvDocument document = application.getCvDocument();
        if (document == null) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "Esta postulación no tiene un CV disponible");
        }

        byte[] content = cvStorageService.readVerified(
                document.getStorageKey(),
                document.getSizeBytes(),
                document.getSha256());
        return new ApplicationCvDownload(
                content,
                document.getOriginalFilename(),
                document.getSizeBytes());
    }

    private String trimToNull(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }

    private void scheduleRollbackCleanup(String storageKey) {
        if (!TransactionSynchronizationManager.isSynchronizationActive()) {
            return;
        }

        TransactionSynchronizationManager.registerSynchronization(
                new TransactionSynchronization() {
                    @Override
                    public void afterCompletion(int status) {
                        if (status != STATUS_COMMITTED) {
                            try {
                                cvStorageService.delete(storageKey);
                            } catch (RuntimeException exception) {
                                LOGGER.error(
                                        "No se pudo limpiar un CV tras revertir la transacción",
                                        exception);
                            }
                        }
                    }
                });
    }

    private void scheduleReplacementCleanup(
                String newStorageKey,
                String previousStorageKey) {
        if (!TransactionSynchronizationManager.isSynchronizationActive()) {
                return;
        }

        TransactionSynchronizationManager.registerSynchronization(
                    new TransactionSynchronization() {
                        @Override
                        public void afterCompletion(int status) {
                            if (status != STATUS_COMMITTED) {
                                deleteStoredCvAfterCompletion(newStorageKey);
                            } else if (previousStorageKey != null) {
                                deleteStoredCvAfterCompletion(previousStorageKey);
                            }
                        }
                    });
    }

    private void scheduleStorageDeletionAfterCommit(String storageKey) {
        if (!TransactionSynchronizationManager.isSynchronizationActive()) {
                return;
        }

        TransactionSynchronizationManager.registerSynchronization(
                    new TransactionSynchronization() {
                        @Override
                        public void afterCompletion(int status) {
                            if (status == STATUS_COMMITTED) {
                                deleteStoredCvAfterCompletion(storageKey);
                        }
                        }
                    });
    }

    private void deleteStoredCvAfterCompletion(String storageKey) {
        try {
                cvStorageService.delete(storageKey);
        } catch (RuntimeException exception) {
                LOGGER.error(
                        "No se pudo limpiar un archivo CV tras completar la transacción",
                        exception);
        }
    }

    private void deleteStoredCvAfterFailure(
            StoredCv storedCv,
            RuntimeException originalException) {
        if (storedCv == null) {
            return;
        }

        try {
            cvStorageService.delete(storedCv.storageKey());
        } catch (RuntimeException cleanupException) {
            originalException.addSuppressed(cleanupException);
            LOGGER.error(
                    "No se pudo limpiar un CV tras fallar el registro de la postulación",
                    cleanupException);
        }
    }

    @Transactional(readOnly = true)
    public List<Application> listMyApplications(
            String email) {

        WorkerProfile worker =
                getAuthenticatedWorker(email);

        return applicationRepository
                .findByWorkerIdOrderByApplicationDateDesc(
                        worker.getId());
    }

    @Transactional(readOnly = true)
    public Application findMyApplication(
            String email,
            Long id) {

        WorkerProfile worker =
                getAuthenticatedWorker(email);

        return applicationRepository
                .findByIdAndWorkerId(
                        id,
                        worker.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "No se encontró la postulación"));
    }

    @Transactional
    public Application cancelMyApplication(
            String email,
            Long id) {

        WorkerProfile worker =
                getAuthenticatedWorker(email);

        Application application = applicationRepository
                .findForUpdate(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "No se encontró la postulación"));

        if (!application.getWorker().getId()
                .equals(worker.getId())) {

            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "No se encontró la postulación");
        }

        if (!"PENDIENTE".equals(application.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Solo puedes cancelar postulaciones pendientes");
        }

        ApplicationCvDocument cvDocument =
                application.getCvDocument();
        if (cvDocument != null) {
            cvDocumentRepository.delete(cvDocument);
            cvDocumentRepository.flush();
            application.setCvDocument(null);
            scheduleStorageDeletionAfterCommit(
                    cvDocument.getStorageKey());
        }

        application.setStatus("CANCELADA");

        applicationRepository.saveAndFlush(application);

        return findById(id);
    }

    @Transactional
    public Application replaceMyApplicationCv(
            String email,
            Long id,
            MultipartFile cvFile) {

        WorkerProfile worker =
                getAuthenticatedWorker(email);

        Application application = applicationRepository
                .findForUpdate(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "No se encontró la postulación"));

        if (!application.getWorker().getId().equals(worker.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "No se encontró la postulación");
        }

        if (application.getJobOffer().getEmploymentType()
                != EmploymentType.FORMAL) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Solo las postulaciones a empleos formales admiten un CV");
        }

        if (!"PENDIENTE".equals(application.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Solo puedes reemplazar el CV de una postulación pendiente");
        }

        StoredCv storedCv = cvStorageService.store(cvFile);
        ApplicationCvDocument cvDocument =
                application.getCvDocument();
        String previousStorageKey = cvDocument == null
                ? null
                : cvDocument.getStorageKey();

        try {
            if (cvDocument == null) {
                cvDocument = ApplicationCvDocument.builder()
                        .application(application)
                        .build();
            }
            cvDocument.setStorageKey(storedCv.storageKey());
            cvDocument.setOriginalFilename(storedCv.originalFilename());
            cvDocument.setMediaType(storedCv.mediaType());
            cvDocument.setSizeBytes(storedCv.sizeBytes());
            cvDocument.setSha256(storedCv.sha256());
            cvDocument.setUploadedAt(LocalDateTime.now());
            cvDocumentRepository.saveAndFlush(cvDocument);
            application.setCvDocument(cvDocument);
            scheduleReplacementCleanup(
                    storedCv.storageKey(),
                    previousStorageKey);
            return application;
        } catch (RuntimeException exception) {
            deleteStoredCvAfterFailure(storedCv, exception);
            throw exception;
        }
    }

    @Transactional(readOnly = true)
    public List<Application> listApplications() {

        return applicationRepository.findAll();
    }

    @Transactional(readOnly = true)
    public Application findById(Long id) {

        return applicationRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "No se encontró la postulación con ID: " + id));
    }

    @Transactional(readOnly = true)
    public List<Application> listByWorker(
            Long workerId) {

        return applicationRepository
                .findByWorkerId(workerId);
    }

    @Transactional(readOnly = true)
    public List<Application> listByJobOffer(
            Long jobOfferId) {

        return applicationRepository
                .findByJobOfferId(jobOfferId);
    }

    @Transactional(readOnly = true)
    public List<Application> listByAuthorizedJobOffer(
            String email,
            Long jobOfferId) {

        User user =
                getAuthenticatedUser(email);

        JobOffer jobOffer =
                getJobOffer(jobOfferId);

        validateJobOfferOwnership(user, jobOffer);

        return applicationRepository
                .findByJobOfferId(jobOfferId);
    }

    @Transactional(readOnly = true)
    public List<Application> listByStatus(
            String status) {

        return applicationRepository.findByStatus(status);
    }

    @Transactional
    public Application updateStatus(
            String email,
            Long id,
            String status) {

        User user =
                getAuthenticatedUser(email);

        if (!hasRole(user, "EMPLEADOR")) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Solo el empleador responsable puede gestionar esta postulación");
        }

        Application application = applicationRepository
                .findForUpdate(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "No se encontró la postulación"));

        if (!application.getJobOffer().getEmployer().getUser().getId()
                .equals(user.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "No eres propietario de esta oferta laboral");
        }

        if (!"ACEPTADA".equals(status)
                && !"RECHAZADA".equals(status)) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "El estado solicitado no es válido");
        }

        if (!"PENDIENTE".equals(application.getStatus())) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "No se puede cambiar una postulación con estado "
                            + application.getStatus());
        }

        if ("ACEPTADA".equals(status)
                && !"ACTIVA".equalsIgnoreCase(
                        application.getJobOffer().getStatus())) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "No se puede aceptar una postulación de una oferta laboral inactiva");
        }

        application.setStatus(status);

        applicationRepository.saveAndFlush(application);

        return findById(id);
    }
}