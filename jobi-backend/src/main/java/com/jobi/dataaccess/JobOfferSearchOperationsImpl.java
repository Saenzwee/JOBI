package com.jobi.dataaccess;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

import org.springframework.stereotype.Repository;

import com.jobi.dto.request.JobOfferSearchRequest;
import com.jobi.entity.EmploymentType;
import com.jobi.entity.JobOffer;
import com.jobi.repository.JobOfferSearchOperations;

import jakarta.persistence.EntityManager;
import jakarta.persistence.TypedQuery;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.CriteriaQuery;
import jakarta.persistence.criteria.JoinType;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import lombok.RequiredArgsConstructor;

@Repository
@RequiredArgsConstructor
public class JobOfferSearchOperationsImpl implements JobOfferSearchOperations {

    private final EntityManager entityManager;

    @Override
    public List<JobOffer> searchActive(JobOfferSearchRequest request) {
        CriteriaBuilder criteriaBuilder = entityManager.getCriteriaBuilder();
        CriteriaQuery<JobOffer> criteriaQuery =
                criteriaBuilder.createQuery(JobOffer.class);
        Root<JobOffer> jobOffer = criteriaQuery.from(JobOffer.class);
        jobOffer.fetch("employer", JoinType.LEFT);

        List<Predicate> predicates = new ArrayList<>();
        predicates.add(criteriaBuilder.equal(
                jobOffer.get("status"),
                "ACTIVA"));

        addKeywordPredicate(request.getKeyword(), jobOffer, criteriaBuilder,
                predicates);
        addTextPredicate(request.getCategory(), jobOffer, "category",
                criteriaBuilder, predicates);
        addContainsPredicate(request.getLocation(), jobOffer, "location",
                criteriaBuilder, predicates);
        addTextPredicate(request.getModality(), jobOffer, "modality",
                criteriaBuilder, predicates);
        addTextPredicate(request.getAvailability(), jobOffer, "availability",
                criteriaBuilder, predicates);
        addTextPredicate(request.getSalaryType(), jobOffer, "salaryType",
                criteriaBuilder, predicates);
        addEmploymentTypePredicate(request, jobOffer, criteriaBuilder,
                predicates);
        addSalaryPredicates(request, jobOffer, criteriaBuilder, predicates);

        criteriaQuery
                .select(jobOffer)
                .distinct(true)
                .where(criteriaBuilder.and(
                        predicates.toArray(Predicate[]::new)))
                .orderBy(
                        criteriaBuilder.desc(jobOffer.get("publishedAt")),
                        criteriaBuilder.desc(jobOffer.get("id")));

        TypedQuery<JobOffer> typedQuery =
                entityManager.createQuery(criteriaQuery);
        return typedQuery.getResultList();
    }

    private void addKeywordPredicate(
            String keyword,
            Root<JobOffer> jobOffer,
            CriteriaBuilder criteriaBuilder,
            List<Predicate> predicates) {

        String normalizedKeyword = normalize(keyword);
        if (normalizedKeyword == null) {
            return;
        }

        String pattern = "%" + escapeLikeWildcards(normalizedKeyword) + "%";
        Predicate titleMatches = criteriaBuilder.like(
                criteriaBuilder.lower(jobOffer.get("title")),
                pattern,
                '\\');
        Predicate descriptionMatches = criteriaBuilder.like(
                criteriaBuilder.lower(jobOffer.get("description")),
                pattern,
                '\\');

        predicates.add(criteriaBuilder.or(titleMatches, descriptionMatches));
    }

    private void addTextPredicate(
            String value,
            Root<JobOffer> jobOffer,
            String attribute,
            CriteriaBuilder criteriaBuilder,
            List<Predicate> predicates) {

        String normalizedValue = normalize(value);
        if (normalizedValue != null) {
            predicates.add(criteriaBuilder.equal(
                    criteriaBuilder.lower(jobOffer.get(attribute)),
                    normalizedValue));
        }
    }

    private void addContainsPredicate(
            String value,
            Root<JobOffer> jobOffer,
            String attribute,
            CriteriaBuilder criteriaBuilder,
            List<Predicate> predicates) {

        String normalizedValue = normalize(value);
        if (normalizedValue != null) {
            String pattern = "%"
                    + escapeLikeWildcards(normalizedValue)
                    + "%";
            predicates.add(criteriaBuilder.like(
                    criteriaBuilder.lower(jobOffer.get(attribute)),
                    pattern,
                    '\\'));
        }
    }

    private void addEmploymentTypePredicate(
            JobOfferSearchRequest request,
            Root<JobOffer> jobOffer,
            CriteriaBuilder criteriaBuilder,
            List<Predicate> predicates) {

        if (Boolean.TRUE.equals(request.getUnclassified())) {
            predicates.add(criteriaBuilder.isNull(
                    jobOffer.get("employmentType")));
        } else {
            EmploymentType employmentType = request.getEmploymentType();
            if (employmentType != null) {
                predicates.add(criteriaBuilder.equal(
                        jobOffer.get("employmentType"),
                        employmentType));
            }
        }
    }

    private void addSalaryPredicates(
            JobOfferSearchRequest request,
            Root<JobOffer> jobOffer,
            CriteriaBuilder criteriaBuilder,
            List<Predicate> predicates) {

        BigDecimal minSalary = request.getMinSalary();
        if (minSalary != null) {
            predicates.add(criteriaBuilder.greaterThanOrEqualTo(
                    jobOffer.<BigDecimal>get("salary"),
                    minSalary));
        }

        BigDecimal maxSalary = request.getMaxSalary();
        if (maxSalary != null) {
            predicates.add(criteriaBuilder.lessThanOrEqualTo(
                    jobOffer.<BigDecimal>get("salary"),
                    maxSalary));
        }
    }

    private String normalize(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }

        return value.trim().toLowerCase(Locale.ROOT);
    }

    private String escapeLikeWildcards(String value) {
        return value
                .replace("\\", "\\\\")
                .replace("%", "\\%")
                .replace("_", "\\_");
    }
}
