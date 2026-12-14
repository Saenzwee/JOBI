
package com.jobi.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.jobi.entity.Application;

@Repository
public interface ApplicationRepository extends JpaRepository<Application, Long>,
        ApplicationLockOperations {

    @Override
    @EntityGraph(attributePaths = {
        "worker",
        "worker.user",
        "jobOffer",
        "jobOffer.employer",
        "cvDocument"
    })
    List<Application> findAll();

    @Override
    @EntityGraph(attributePaths = {
        "worker",
        "worker.user",
        "jobOffer",
        "jobOffer.employer",
        "cvDocument"
    })
    Optional<Application> findById(Long id);

    boolean existsByWorkerIdAndJobOfferId(
            Long workerId,
            Long jobOfferId);

    long countByJobOfferId(Long jobOfferId);

    @EntityGraph(attributePaths = {
        "worker",
        "worker.user",
        "jobOffer",
        "jobOffer.employer",
        "cvDocument"
    })
    List<Application> findByWorkerId(Long workerId);

    @EntityGraph(attributePaths = {
        "worker",
        "worker.user",
        "jobOffer",
        "jobOffer.employer",
        "cvDocument"
    })
    List<Application> findByJobOfferId(Long jobOfferId);

    @EntityGraph(attributePaths = {
        "worker",
        "worker.user",
        "jobOffer",
        "jobOffer.employer",
        "cvDocument"
    })
    List<Application> findByStatus(String status);

    @EntityGraph(attributePaths = {
        "worker",
        "worker.user",
        "jobOffer",
        "jobOffer.employer",
        "cvDocument"
    })
    List<Application> findByWorkerIdOrderByApplicationDateDesc(
            Long workerId);

    @EntityGraph(attributePaths = {
        "worker",
        "worker.user",
        "jobOffer",
        "jobOffer.employer",
        "cvDocument"
    })
    Optional<Application> findByIdAndWorkerId(
            Long id,
            Long workerId);

}
