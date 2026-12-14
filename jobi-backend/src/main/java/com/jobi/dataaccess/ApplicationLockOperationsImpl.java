package com.jobi.dataaccess;

import java.util.Map;
import java.util.Optional;

import org.springframework.stereotype.Repository;

import com.jobi.entity.Application;
import com.jobi.repository.ApplicationLockOperations;

import jakarta.persistence.EntityGraph;
import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import jakarta.persistence.Subgraph;
import lombok.RequiredArgsConstructor;

@Repository
@RequiredArgsConstructor
public class ApplicationLockOperationsImpl
        implements ApplicationLockOperations {

    private static final String FETCH_GRAPH_HINT = "jakarta.persistence.fetchgraph";

    private final EntityManager entityManager;

    @Override
    public Optional<Application> findForUpdate(Long id) {
        EntityGraph<Application> entityGraph =
                entityManager.createEntityGraph(Application.class);
        Subgraph<?> workerGraph = entityGraph.addSubgraph("worker");
        workerGraph.addAttributeNodes("user");
        Subgraph<?> jobOfferGraph = entityGraph.addSubgraph("jobOffer");
        jobOfferGraph.addAttributeNodes("employer");
        entityGraph.addAttributeNodes("cvDocument");

        Application application = entityManager.find(
                Application.class,
                id,
                LockModeType.PESSIMISTIC_WRITE,
                Map.of(FETCH_GRAPH_HINT, entityGraph));

        return Optional.ofNullable(application);
    }
}
