package com.jobi.dataaccess;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Set;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;

import com.jobi.dto.request.JobOfferSearchRequest;
import com.jobi.entity.EmploymentType;
import com.jobi.entity.EmployerProfile;
import com.jobi.entity.JobOffer;
import com.jobi.entity.User;
import com.jobi.repository.JobOfferRepository;

import jakarta.persistence.EntityManager;

@DataJpaTest
class JobOfferSearchOperationsTest {

    @Autowired
    private EntityManager entityManager;

    @Autowired
    private JobOfferRepository jobOfferRepository;

    private JobOffer titleMatch;
    private JobOffer descriptionMatch;
    private JobOffer otherActive;
    private JobOffer unclassified;

    @BeforeEach
    void setUp() {
        EmployerProfile employer = createEmployer();

        titleMatch = createOffer(
                employer,
                "Backend Developer",
                "Diseño de servicios",
                "Tecnología",
                "Lima",
                "REMOTO",
                EmploymentType.FORMAL,
                "Tiempo completo",
                "MENSUAL",
                "3000.00",
                "ACTIVA",
                3);
        descriptionMatch = createOffer(
                employer,
                "Analista de Datos",
                "Experiencia en BACKEND y SQL",
                "Tecnología",
                "Lima Centro",
                "HIBRIDO",
                EmploymentType.FORMAL,
                "Tiempo completo",
                "MENSUAL",
                "4500.00",
                "ACTIVA",
                2);
        otherActive = createOffer(
                employer,
                "Vendedor",
                "Atención y ventas",
                "Comercio",
                "Cusco",
                "PRESENCIAL",
                EmploymentType.INFORMAL,
                "Fines de semana",
                "POR_DIA",
                "180.00",
                "ACTIVA",
                1);
        unclassified = createOffer(
                employer,
                "Asistente",
                "Apoyo administrativo",
                "Servicios",
                "Arequipa",
                "PRESENCIAL",
                null,
                null,
                null,
                null,
                "ACTIVA",
                4);
        createOffer(
                employer,
                "Backend Developer temporal",
                "Backend para una campaña",
                "Tecnología",
                "Lima",
                "REMOTO",
                EmploymentType.FORMAL,
                "Tiempo completo",
                "MENSUAL",
                "5000.00",
                "INACTIVA",
                5);

        entityManager.flush();
        entityManager.clear();
    }

    @Test
    void returnsOnlyActiveOffersInStableOrderWithoutFilters() {
        List<JobOffer> results = jobOfferRepository.searchActive(
                JobOfferSearchRequest.builder().build());

        assertEquals(
                List.of(
                        unclassified.getId(),
                        titleMatch.getId(),
                        descriptionMatch.getId(),
                        otherActive.getId()),
                ids(results));

        entityManager.clear();
        assertEquals(
                "Empresa de prueba",
                results.get(0).getEmployer().getCompanyName());
    }

    @Test
    void combinesIndividualTextAndEnumFilters() {
        assertEquals(
                List.of(titleMatch.getId(), descriptionMatch.getId()),
                ids(jobOfferRepository.searchActive(
                        JobOfferSearchRequest.builder()
                                .category("tecnología")
                                .build())));
        assertEquals(
                List.of(titleMatch.getId(), descriptionMatch.getId()),
                ids(jobOfferRepository.searchActive(
                        JobOfferSearchRequest.builder()
                                .location("lima")
                                .build())));
        assertEquals(
                List.of(descriptionMatch.getId()),
                ids(jobOfferRepository.searchActive(
                        JobOfferSearchRequest.builder()
                                .modality("hibrido")
                                .build())));
        assertEquals(
                List.of(titleMatch.getId(), descriptionMatch.getId()),
                ids(jobOfferRepository.searchActive(
                        JobOfferSearchRequest.builder()
                                .employmentType(EmploymentType.FORMAL)
                                .build())));
        assertEquals(
                List.of(titleMatch.getId(), descriptionMatch.getId()),
                ids(jobOfferRepository.searchActive(
                        JobOfferSearchRequest.builder()
                                .availability("tiempo completo")
                                .build())));
        assertEquals(
                List.of(titleMatch.getId(), descriptionMatch.getId()),
                ids(jobOfferRepository.searchActive(
                        JobOfferSearchRequest.builder()
                                .salaryType("mensual")
                                .build())));
        assertEquals(
                List.of(unclassified.getId()),
                ids(jobOfferRepository.searchActive(
                        JobOfferSearchRequest.builder()
                                .unclassified(true)
                                .build())));
    }

    @Test
    void keywordMatchesTitleOrDescriptionAndOtherFiltersUseAnd() {
        List<JobOffer> keywordResults = jobOfferRepository.searchActive(
                JobOfferSearchRequest.builder()
                        .keyword("backend")
                        .build());

        assertEquals(
                List.of(titleMatch.getId(), descriptionMatch.getId()),
                ids(keywordResults));

        List<JobOffer> combinedResults = jobOfferRepository.searchActive(
                JobOfferSearchRequest.builder()
                        .keyword("backend")
                        .category("tecnología")
                        .location("lima")
                        .modality("remoto")
                        .employmentType(EmploymentType.FORMAL)
                        .build());

        assertEquals(List.of(titleMatch.getId()), ids(combinedResults));
    }

    @Test
    void appliesSalaryBoundsAndReturnsEmptyWhenNothingMatches() {
        assertEquals(
                List.of(titleMatch.getId()),
                ids(jobOfferRepository.searchActive(
                        JobOfferSearchRequest.builder()
                                .minSalary(new BigDecimal("2500.00"))
                                .maxSalary(new BigDecimal("4000.00"))
                                .build())));
        assertEquals(
                List.of(descriptionMatch.getId()),
                ids(jobOfferRepository.searchActive(
                        JobOfferSearchRequest.builder()
                                .minSalary(new BigDecimal("4000.01"))
                                .build())));
        assertTrue(jobOfferRepository.searchActive(
                JobOfferSearchRequest.builder()
                        .keyword("no existe este puesto")
                        .build())
                .isEmpty());
    }

    private EmployerProfile createEmployer() {
        User user = User.builder()
                .name("Empleador")
                .lastName("Prueba")
                .email("employer@example.test")
                .passwordHash("test-only-hash")
                .active(true)
                .roles(Set.of())
                .build();
        entityManager.persist(user);

        EmployerProfile employer = EmployerProfile.builder()
                .user(user)
                .employerType("EMPRESA")
                .companyName("Empresa de prueba")
                .build();
        entityManager.persist(employer);
        return employer;
    }

    private JobOffer createOffer(
            EmployerProfile employer,
            String title,
            String description,
            String category,
            String location,
            String modality,
            EmploymentType employmentType,
            String availability,
            String salaryType,
            String salary,
            String status,
            int publishedDay) {

        JobOffer jobOffer = JobOffer.builder()
                .employer(employer)
                .title(title)
                .description(description)
                .category(category)
                .location(location)
                .modality(modality)
                .employmentType(employmentType)
                .availability(availability)
                .salary(salary == null ? null : new BigDecimal(salary))
                .salaryType(salaryType)
                .publishedAt(LocalDateTime.of(
                        2026, 12, publishedDay, 10, 0))
                .status(status)
                .build();
        entityManager.persist(jobOffer);
        return jobOffer;
    }

    private List<Long> ids(List<JobOffer> jobOffers) {
        return jobOffers.stream()
                .map(JobOffer::getId)
                .toList();
    }
}
