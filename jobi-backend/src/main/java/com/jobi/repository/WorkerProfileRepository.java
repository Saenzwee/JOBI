
package com.jobi.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.jobi.entity.WorkerProfile;

@Repository
public interface WorkerProfileRepository extends JpaRepository<WorkerProfile, Long> {

    @EntityGraph(attributePaths = {"user"})
    Optional<WorkerProfile> findByUserId(Long userId);

    @EntityGraph(attributePaths = {"user"})
    Optional<WorkerProfile> findById(Long id);

    boolean existsByUserId(Long userId);
}
