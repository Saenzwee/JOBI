
package com.jobi.business;

import java.time.LocalDate;
import java.util.List;

import java.util.Objects;
import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.jobi.dto.request.JobOfferRequest;
import com.jobi.dto.request.JobOfferSearchRequest;
import com.jobi.dto.request.JobOfferUpdateRequest;
import com.jobi.entity.EmploymentType;
import com.jobi.entity.EmployerProfile;
import com.jobi.entity.JobOffer;
import com.jobi.entity.User;
import com.jobi.repository.ApplicationRepository;
import com.jobi.repository.EmployerProfileRepository;
import com.jobi.repository.JobOfferRepository;
import com.jobi.repository.UserRepository;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class JobOfferBusiness {

    private final JobOfferRepository jobOfferRepository;
    private final EmployerProfileRepository employerProfileRepository;
    private final ApplicationRepository applicationRepository;
    private final UserRepository userRepository;

    private User getAuthenticatedEmployerUser(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.UNAUTHORIZED,
                        "No se encontró el usuario autenticado"));

        boolean hasEmployerRole = user.getRoles().stream()
                .anyMatch(role -> "EMPLEADOR".equals(role.getName()));
        if (!Boolean.TRUE.equals(user.getActive()) || !hasEmployerRole) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "No tienes permiso para gestionar ofertas laborales");
        }
        return user;
    }

    private EmployerProfile getAuthenticatedEmployer(
            String email) {
        User user = getAuthenticatedEmployerUser(email);
        return employerProfileRepository.findByUserId(user.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Completa tu perfil de empleador antes de publicar"));
    }

    @Transactional
    public JobOffer createJobOffer(
            String email,
            JobOfferRequest request) {

        EmployerProfile employer = getAuthenticatedEmployer(email);
        if (!employer.getId().equals(request.getEmployerId())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "No puedes publicar ofertas en nombre de otro empleador");
        }

        if (request.getEmploymentType() == EmploymentType.INFORMAL
                && request.getSalaryType() != null
                && !Set.of("POR_HORA", "POR_DIA", "POR_SERVICIO")
                        .contains(request.getSalaryType())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Para empleos informales el tipo de remuneración debe ser por hora, día o servicio");
        }

        validateDeadline(request.getDeadline(), null);

        JobOffer jobOffer = JobOffer.builder()
                .employer(employer)
                .title(request.getTitle())
                .description(request.getDescription())
                .category(request.getCategory())
                .location(request.getLocation())
                .modality(request.getModality())
                .employmentType(request.getEmploymentType())
                .availability(request.getAvailability())
                .salary(request.getSalary())
                .salaryType(request.getSalaryType())
                .deadline(request.getDeadline())
                .build();

        return jobOfferRepository.save(jobOffer);
    }

    @Transactional
    public JobOffer updateEmploymentType(
            String email,
            Long jobOfferId,
            EmploymentType employmentType) {

        User user = getAuthenticatedEmployerUser(email);
        JobOffer jobOffer = jobOfferRepository.findForUpdate(jobOfferId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "No se encontró la oferta laboral"));

        if (!jobOffer.getEmployer().getUser().getId().equals(user.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "No eres propietario de esta oferta laboral");
        }

        if (!Objects.equals(jobOffer.getEmploymentType(), employmentType)
                && applicationRepository.countByJobOfferId(jobOfferId) > 0) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "No se puede cambiar el tipo de empleo porque la oferta ya tiene postulaciones");
        }

        jobOffer.setEmploymentType(employmentType);
        return jobOfferRepository.saveAndFlush(jobOffer);
    }
    
    private JobOffer getOwnedOffer(String email, Long jobOfferId) {
        User user = getAuthenticatedEmployerUser(email);

        JobOffer jobOffer = jobOfferRepository.findForUpdate(jobOfferId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "No se encontró la oferta laboral"));

        if (!jobOffer.getEmployer().getUser().getId().equals(user.getId())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "No eres propietario de esta oferta laboral");
        }

        return jobOffer;
    }

    @Transactional
    public JobOffer updateJobOffer(
            String email,
            Long jobOfferId,
            JobOfferUpdateRequest request) {

        JobOffer jobOffer = getOwnedOffer(email, jobOfferId);

        if ("CERRADA".equals(jobOffer.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Reabre la oferta antes de editarla");
        }

        if (jobOffer.getEmploymentType() == EmploymentType.INFORMAL
                && request.getSalaryType() != null
                && !Set.of("POR_HORA", "POR_DIA", "POR_SERVICIO")
                        .contains(request.getSalaryType())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Para empleos informales el tipo de remuneración debe ser por hora, día o servicio");
        }

        validateDeadline(request.getDeadline(), jobOffer.getDeadline());

        jobOffer.setTitle(request.getTitle());
        jobOffer.setDescription(request.getDescription());
        jobOffer.setCategory(request.getCategory());
        jobOffer.setLocation(request.getLocation());
        jobOffer.setModality(request.getModality());
        jobOffer.setAvailability(request.getAvailability());
        jobOffer.setSalary(request.getSalary());
        jobOffer.setSalaryType(request.getSalaryType());
        jobOffer.setDeadline(request.getDeadline());

        return jobOfferRepository.saveAndFlush(jobOffer);
    }

    private void validateDeadline(LocalDate requested, LocalDate existing) {
        // Una oferta antigua puede conservar su fecha; una nueva fecha no puede
        // estar en el pasado. El campo sigue siendo opcional.
        if (requested != null && !requested.equals(existing)
                && requested.isBefore(LocalDate.now())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "La fecha límite no puede ser anterior a hoy");
        }
    }

    @Transactional
    public JobOffer updateStatus(
            String email,
            Long jobOfferId,
            String status) {

        JobOffer jobOffer = getOwnedOffer(email, jobOfferId);
        jobOffer.setStatus(status);

        return jobOfferRepository.saveAndFlush(jobOffer);
    }

    @Transactional
    public void deleteJobOffer(String email, Long jobOfferId) {
        JobOffer jobOffer = getOwnedOffer(email, jobOfferId);

        if (applicationRepository.countByJobOfferId(jobOfferId) > 0) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "No se puede eliminar una oferta con postulaciones. Ciérrala en su lugar");
        }

        jobOfferRepository.delete(jobOffer);
    }

    @Transactional(readOnly = true)
    public List<JobOffer> listJobOffers() {
        return jobOfferRepository.findAll();
    }

    @Transactional(readOnly = true)
    public List<JobOffer> listActiveJobOffers() {
        return jobOfferRepository.findByStatus("ACTIVA");
    }

    @Transactional(readOnly = true)
    public List<JobOffer> searchActiveJobOffers(
            JobOfferSearchRequest request) {
        return jobOfferRepository.searchActive(request);
    }

    @Transactional(readOnly = true)
    public JobOffer findById(Long id) {
        return jobOfferRepository.findById(id)
                .orElseThrow(() -> new RuntimeException(
                        "No se encontró la oferta laboral con ID: " + id));
    }

    @Transactional(readOnly = true)
    public List<JobOffer> findByCategory(String category) {
        return jobOfferRepository.findByCategoryIgnoreCase(category);
    }

    @Transactional(readOnly = true)
    public List<JobOffer> findByLocation(String location) {
        return jobOfferRepository.findByLocationContainingIgnoreCase(location);
    }

    @Transactional(readOnly = true)
    public List<JobOffer> listByEmployer(Long employerId) {
        return jobOfferRepository.findByEmployerId(employerId);
    }
}
