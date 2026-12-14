
package com.jobi.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.jobi.entity.Contract;

@Repository
public interface ContractRepository extends JpaRepository<Contract, Long>,
        ContractLockOperations {

    @Override
    @EntityGraph(attributePaths = {
        "application",
        "application.worker",
        "application.worker.user",
        "application.jobOffer",
        "application.jobOffer.employer",
        "application.jobOffer.employer.user"
    })
    List<Contract> findAll();

    @Override
    @EntityGraph(attributePaths = {
        "application",
        "application.worker",
        "application.worker.user",
        "application.jobOffer",
        "application.jobOffer.employer",
        "application.jobOffer.employer.user"
    })
    Optional<Contract> findById(Long id);

    boolean existsByApplicationId(Long applicationId);

    @EntityGraph(attributePaths = {
        "application",
        "application.worker",
        "application.worker.user",
        "application.jobOffer",
        "application.jobOffer.employer",
        "application.jobOffer.employer.user"
    })
    Optional<Contract> findByApplicationId(Long applicationId);

    @EntityGraph(attributePaths = {
        "application",
        "application.worker",
        "application.worker.user",
        "application.jobOffer",
        "application.jobOffer.employer",
        "application.jobOffer.employer.user"
    })
    List<Contract> findByApplicationWorkerUserIdOrderByCreatedAtDesc(
            Long userId);

    @EntityGraph(attributePaths = {
        "application",
        "application.worker",
        "application.worker.user",
        "application.jobOffer",
        "application.jobOffer.employer",
        "application.jobOffer.employer.user"
    })
    List<Contract> findByApplicationJobOfferEmployerUserIdOrderByCreatedAtDesc(
            Long userId);

}
