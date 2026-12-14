package com.jobi.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.jobi.entity.ApplicationCvDocument;

@Repository
public interface ApplicationCvDocumentRepository
        extends JpaRepository<ApplicationCvDocument, Long> {

    Optional<ApplicationCvDocument> findByApplicationId(Long applicationId);
}
