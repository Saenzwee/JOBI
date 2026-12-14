package com.jobi.service;

import com.jobi.business.JobOfferBusiness;
import com.jobi.dto.request.JobOfferUpdateRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import java.util.List;
import com.jobi.dto.request.JobOfferRequest;
import com.jobi.dto.request.JobOfferSearchRequest;
import com.jobi.entity.JobOffer;
import com.jobi.entity.EmployerProfile;
import com.jobi.repository.JobOfferRepository;
import com.jobi.repository.EmployerProfileRepository;

@Service
@RequiredArgsConstructor
public class JobOfferService {
    private final JobOfferBusiness business;

    public JobOffer createJobOffer(
            String email,
            JobOfferRequest request) {
        return business.createJobOffer(email, request);
    }

    public JobOffer updateEmploymentType(
            String email,
            Long jobOfferId,
            com.jobi.entity.EmploymentType employmentType) {
        return business.updateEmploymentType(
                email,
                jobOfferId,
                employmentType);
    }

    public List<JobOffer> listJobOffers() {
        return business.listJobOffers();
    }

    public List<JobOffer> listActiveJobOffers() {
        return business.listActiveJobOffers();
    }

    public List<JobOffer> searchActiveJobOffers(
            JobOfferSearchRequest request) {
        return business.searchActiveJobOffers(request);
    }

    public JobOffer findById(Long id) {
        return business.findById(id);
    }

    public List<JobOffer> findByCategory(String category) {
        return business.findByCategory(category);
    }

    public List<JobOffer> findByLocation(String location) {
        return business.findByLocation(location);
    }

    public List<JobOffer> listByEmployer(Long employerId) {
        return business.listByEmployer(employerId);
    }
    
    public JobOffer updateJobOffer(
            String email,
            Long jobOfferId,
            JobOfferUpdateRequest request) {
        return business.updateJobOffer(email, jobOfferId, request);
    }

    public JobOffer updateStatus(
            String email,
            Long jobOfferId,
            String status) {
        return business.updateStatus(email, jobOfferId, status);
    }

    public void deleteJobOffer(String email, Long jobOfferId) {
        business.deleteJobOffer(email, jobOfferId);
    }

}
