
package com.jobi.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.jobi.entity.JobOffer;

@Repository
public interface JobOfferRepository extends JpaRepository<JobOffer, Long>,
        JobOfferLockOperations, JobOfferSearchOperations {

    @Override
    @EntityGraph(attributePaths = {"employer"})
    List<JobOffer> findAll();

    @Override
    @EntityGraph(attributePaths = {"employer"})
    Optional<JobOffer> findById(Long id);

    @EntityGraph(attributePaths = {"employer"})
    List<JobOffer> findByStatus(String status);

    @EntityGraph(attributePaths = {"employer"})
    List<JobOffer> findByCategoryIgnoreCase(String category);

    @EntityGraph(attributePaths = {"employer"})
    List<JobOffer> findByLocationContainingIgnoreCase(String location);

    @EntityGraph(attributePaths = {"employer"})
    List<JobOffer> findByEmployerId(Long employerId);

}
