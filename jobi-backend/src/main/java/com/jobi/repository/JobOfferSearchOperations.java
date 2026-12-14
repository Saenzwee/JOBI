package com.jobi.repository;

import java.util.List;

import com.jobi.dto.request.JobOfferSearchRequest;
import com.jobi.entity.JobOffer;

public interface JobOfferSearchOperations {

    List<JobOffer> searchActive(JobOfferSearchRequest request);
}
