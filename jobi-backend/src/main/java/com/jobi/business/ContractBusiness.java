package com.jobi.business;

import java.util.List;
import java.util.Objects;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

import com.jobi.dto.request.ContractRequest;
import com.jobi.dto.response.ContractResponse;
import com.jobi.entity.Contract;
import com.jobi.entity.Application;
import com.jobi.entity.User;
import com.jobi.repository.ContractRepository;
import com.jobi.repository.ApplicationRepository;
import com.jobi.repository.UserRepository;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class ContractBusiness {

    private final ContractRepository contractRepository;
    private final ApplicationRepository applicationRepository;
    private final UserRepository userRepository;

    @Transactional
    public ContractResponse createContract(
            String email,
            ContractRequest request) {

        User user = getAuthenticatedUser(email);

        if (!hasRole(user, "EMPLEADOR")) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Solo los empleadores pueden generar contratos");
        }

        Application application = applicationRepository
                .findById(request.getApplicationId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "No se encontró la postulación"));

        if (!isEmployerOwner(user, application)) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "No se encontró la postulación");
        }

        if (!"ACEPTADA".equals(application.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Solo se pueden generar contratos para postulaciones aceptadas");
        }

        if (contractRepository.existsByApplicationId(
                application.getId())) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Esta postulación ya tiene un contrato registrado");
        }

        if (request.getEndDate() != null
                && request.getEndDate().isBefore(
                        request.getStartDate())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "La fecha de finalización no puede ser anterior a la fecha de inicio");
        }

        if (Objects.equals(
                application.getWorker().getUser().getId(),
                user.getId())) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "No puedes generar un contrato laboral contigo mismo");
        }

        Contract contract = Contract.builder()
                .application(application)
                .startDate(request.getStartDate())
                .endDate(request.getEndDate())
                .salary(request.getSalary())
                .conditions(
                        request.getConditions() == null
                            ? null
                            : request.getConditions().trim())
                .status("PENDIENTE")
                .build();

        try {

            Contract guardado = contractRepository
                    .saveAndFlush(contract);

            return toResponse(guardado);

        } catch (DataIntegrityViolationException exception) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "No se pudo registrar el contrato por un conflicto de datos",
                    exception);
        }
    }

    @Transactional(readOnly = true)
    public List<ContractResponse> listContracts(String email) {

        User user = getAuthenticatedUser(email);

        if (!hasRole(user, "ADMIN")) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "No tienes permiso para consultar todos los contratos");
        }

        return contractRepository.findAll()
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ContractResponse> listMyWorkerContracts(
            String email) {

        User user = getAuthenticatedUser(email);

        if (!hasRole(user, "TRABAJADOR")) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "No tienes el rol de trabajador");
        }

        return contractRepository
                .findByApplicationWorkerUserIdOrderByCreatedAtDesc(
                        user.getId())
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ContractResponse> listMyEmployerContracts(
            String email) {

        User user = getAuthenticatedUser(email);

        if (!hasRole(user, "EMPLEADOR")) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "No tienes el rol de empleador");
        }

        return contractRepository
                .findByApplicationJobOfferEmployerUserIdOrderByCreatedAtDesc(
                        user.getId())
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public ContractResponse findById(
            String email,
            Long id) {

        User user = getAuthenticatedUser(email);

        Contract contract = getContract(id);

        validateAccess(user, contract);

        return toResponse(contract);
    }

    @Transactional(readOnly = true)
    public ContractResponse findByApplication(
            String email,
            Long applicationId) {

        User user = getAuthenticatedUser(email);

        Contract contract = contractRepository
                .findByApplicationId(applicationId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "No se encontró un contrato para la postulación"));

        validateAccess(user, contract);

        return toResponse(contract);
    }

    @Transactional
    public ContractResponse updateStatus(
            String email,
            Long id,
            String status) {

        User user = getAuthenticatedUser(email);

        Contract contract = contractRepository
                .findForUpdate(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "No se encontró el contrato"));

        validateAccess(user, contract);

        String currentStatus = contract.getStatus();

        boolean worker = isWorkerOwner(
                user,
                contract.getApplication());

        boolean employer = isEmployerOwner(
                user,
                contract.getApplication());

        boolean isAdmin = hasRole(user, "ADMIN");

        boolean isValidTransition = switch (currentStatus) {

            case "PENDIENTE" ->
                    "ACTIVO".equals(status)
                    || "CANCELADO".equals(status);

            case "ACTIVO" ->
                    "FINALIZADO".equals(status)
                    || "CANCELADO".equals(status);

            default -> false;
        };

        if (!isValidTransition) {

            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "No se puede cambiar el contrato de "
                            + currentStatus + " a " + status);
        }

        boolean isAuthorized = switch (status) {

            case "ACTIVO" -> worker;

            case "FINALIZADO" ->
                    employer || isAdmin;

            case "CANCELADO" ->

                    "PENDIENTE".equals(currentStatus)
                        ? worker || employer || isAdmin
                        : isAdmin;

            default -> false;
        };

        if (!isAuthorized) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "No tienes permiso para realizar esta operación");
        }

        contract.setStatus(status);

        Contract actualizado = contractRepository
                .saveAndFlush(contract);

        return toResponse(actualizado);
    }

    private User getAuthenticatedUser(String email) {

        User user = userRepository
                .findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "No se encontró el usuario autenticado"));

        if (!Boolean.TRUE.equals(user.getActive())) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "La cuenta se encuentra desactivada");
        }

        return user;
    }

    private boolean hasRole(
            User user,
            String roleName) {

        return user.getRoles()
                .stream()
                .anyMatch(item -> roleName.equals(item.getName()));
    }

    private boolean isWorkerOwner(
            User user,
            Application application) {

        return hasRole(user, "TRABAJADOR")
                && Objects.equals(
                        application.getWorker()
                                .getUser()
                                .getId(),
                        user.getId());
    }

    private boolean isEmployerOwner(
            User user,
            Application application) {

        return hasRole(user, "EMPLEADOR")
                && Objects.equals(
                        application.getJobOffer()
                                .getEmployer()
                                .getUser()
                                .getId(),
                        user.getId());
    }

    private void validateAccess(
            User user,
            Contract contract) {

        Application application = contract.getApplication();

        boolean isAuthorized = hasRole(user, "ADMIN")
                || isWorkerOwner(user, application)
                || isEmployerOwner(user, application);

        if (!isAuthorized) {

            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "No se encontró el contrato");
        }
    }

    private Contract getContract(Long id) {

        return contractRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "No se encontró el contrato"));
    }

    private ContractResponse toResponse(
            Contract contract) {

        Application application = contract.getApplication();

        return ContractResponse.builder()
                .id(contract.getId())
                .applicationId(application.getId())
                .workerId(application.getWorker().getId())
                .workerFirstName(
                        application.getWorker()
                                .getUser()
                                .getName())
                .workerLastName(
                        application.getWorker()
                                .getUser()
                                .getLastName())
                .jobOfferId(application.getJobOffer().getId())
                .jobTitle(application.getJobOffer().getTitle())
                .companyName(
                        application.getJobOffer()
                                .getEmployer()
                                .getCompanyName())
                .startDate(contract.getStartDate())
                .endDate(contract.getEndDate())
                .salary(contract.getSalary())
                .conditions(contract.getConditions())
                .status(contract.getStatus())
                .createdAt(contract.getCreatedAt())
                .build();
    }
}