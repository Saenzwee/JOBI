package com.jobi.dataaccess;

import java.util.Map;
import java.util.Optional;

import org.springframework.stereotype.Repository;

import com.jobi.entity.JobOffer;
import com.jobi.repository.JobOfferLockOperations;

import jakarta.persistence.EntityGraph;
import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import jakarta.persistence.Subgraph;
import lombok.RequiredArgsConstructor;

@Repository
@RequiredArgsConstructor
public class JobOfferLockOperationsImpl implements JobOfferLockOperations {

    private static final String FETCH_GRAPH_HINT = "jakarta.persistence.fetchgraph";

    private final EntityManager entityManager;

    @Override
    public Optional<JobOffer> findForUpdate(Long id) {
        EntityGraph<JobOffer> entityGraph =
                entityManager.createEntityGraph(JobOffer.class);
        Subgraph<?> employerGraph = entityGraph.addSubgraph("employer");
        employerGraph.addAttributeNodes("user");

        JobOffer jobOffer = entityManager.find(
                JobOffer.class,
                id,
                LockModeType.PESSIMISTIC_WRITE,
                Map.of(FETCH_GRAPH_HINT, entityGraph));

        return Optional.ofNullable(jobOffer);
    }
}
