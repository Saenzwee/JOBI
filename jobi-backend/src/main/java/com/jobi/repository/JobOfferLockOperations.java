package com.jobi.repository;

import java.util.Optional;

import com.jobi.entity.JobOffer;

public interface JobOfferLockOperations {

    Optional<JobOffer> findForUpdate(Long id);
}
