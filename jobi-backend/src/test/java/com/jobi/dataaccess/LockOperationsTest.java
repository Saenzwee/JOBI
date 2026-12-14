package com.jobi.dataaccess;

import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.doReturn;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Map;

import org.junit.jupiter.api.Test;

import com.jobi.entity.Application;
import com.jobi.entity.Contract;
import com.jobi.entity.JobOffer;

import jakarta.persistence.EntityGraph;
import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import jakarta.persistence.Subgraph;

class LockOperationsTest {

    @Test
    void jobOfferLockLoadsEmployerGraph() {
        EntityManager entityManager = mock(EntityManager.class);
        EntityGraph<JobOffer> entityGraph = mockEntityGraph();
        Subgraph<Object> employerGraph = mockSubgraph();
        when(entityManager.createEntityGraph(JobOffer.class))
                .thenReturn(entityGraph);
        doReturn(employerGraph).when(entityGraph).addSubgraph("employer");

        assertTrue(new JobOfferLockOperationsImpl(entityManager)
                .findForUpdate(7L)
                .isEmpty());

        verify(employerGraph).addAttributeNodes("user");
        verify(entityManager).find(
                JobOffer.class,
                7L,
                LockModeType.PESSIMISTIC_WRITE,
                Map.of("jakarta.persistence.fetchgraph", entityGraph));
    }

    @Test
    void applicationLockLoadsWorkerEmployerAndCvGraph() {
        EntityManager entityManager = mock(EntityManager.class);
        EntityGraph<Application> entityGraph = mockEntityGraph();
        Subgraph<Object> workerGraph = mockSubgraph();
        Subgraph<Object> jobOfferGraph = mockSubgraph();
        Subgraph<Object> employerGraph = mockSubgraph();
        when(entityManager.createEntityGraph(Application.class))
                .thenReturn(entityGraph);
        doReturn(workerGraph).when(entityGraph).addSubgraph("worker");
        doReturn(jobOfferGraph).when(entityGraph).addSubgraph("jobOffer");
        doReturn(employerGraph).when(jobOfferGraph).addSubgraph("employer");

        assertTrue(new ApplicationLockOperationsImpl(entityManager)
                .findForUpdate(8L)
                .isEmpty());

        verify(workerGraph).addAttributeNodes("user");
        verify(jobOfferGraph).addAttributeNodes("employer");
        verify(entityGraph).addAttributeNodes("cvDocument");
        verify(entityManager).find(
                Application.class,
                8L,
                LockModeType.PESSIMISTIC_WRITE,
                Map.of("jakarta.persistence.fetchgraph", entityGraph));
    }

    @Test
    void contractLockUsesPessimisticWrite() {
        EntityManager entityManager = mock(EntityManager.class);

        assertTrue(new ContractLockOperationsImpl(entityManager)
                .findForUpdate(9L)
                .isEmpty());

        verify(entityManager).find(
                Contract.class,
                9L,
                LockModeType.PESSIMISTIC_WRITE);
    }

    @SuppressWarnings("unchecked")
    private static <T> EntityGraph<T> mockEntityGraph() {
        return mock(EntityGraph.class);
    }

    @SuppressWarnings("unchecked")
    private static Subgraph<Object> mockSubgraph() {
        return mock(Subgraph.class);
    }
}
