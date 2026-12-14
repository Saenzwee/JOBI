package com.jobi.service;

import java.util.List;

import com.jobi.dto.request.ApplicationRequest;
import com.jobi.dto.response.ApplicationCvDownload;
import com.jobi.entity.Application;
import com.jobi.business.ApplicationBusiness;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

@Service
@RequiredArgsConstructor
public class ApplicationService {
    private final ApplicationBusiness business;

    public Application createApplication(String email, ApplicationRequest request) {
        return business.createApplication(email, request, null);
    }

    public Application createApplication(
            String email,
            ApplicationRequest request,
            MultipartFile cvFile) {
        return business.createApplication(email, request, cvFile);
    }

    public ApplicationCvDownload downloadCv(
            String email,
            Long applicationId) {
        return business.downloadCv(email, applicationId);
    }

    public List<Application> listMyApplications(String email) {
        return business.listMyApplications(email);
    }

    public Application findMyApplication(String email, Long id) {
        return business.findMyApplication(email, id);
    }

    public Application cancelMyApplication(String email, Long id) {
        return business.cancelMyApplication(email, id);
    }

    public Application replaceMyApplicationCv(
            String email,
            Long id,
            MultipartFile cvFile) {
        return business.replaceMyApplicationCv(email, id, cvFile);
    }

    public List<Application> listApplications() {
        return business.listApplications();
    }

    public Application findById(Long id) {
        return business.findById(id);
    }

    public List<Application> listByWorker(Long workerId) {
        return business.listByWorker(workerId);
    }

    public List<Application> listByJobOffer(Long jobOfferId) {
        return business.listByJobOffer(jobOfferId);
    }

    public List<Application> listByAuthorizedJobOffer(String email, Long jobOfferId) {
        return business.listByAuthorizedJobOffer(email, jobOfferId);
    }

    public List<Application> listByStatus(String status) {
        return business.listByStatus(status);
    }

    public Application updateStatus(String email, Long id, String status) {
        return business.updateStatus(email, id, status);
    }

}
