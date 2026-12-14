package com.jobi.service;

import com.jobi.business.WorkerProfileBusiness;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import com.jobi.dto.request.WorkerProfileRequest;
import com.jobi.entity.WorkerProfile;
import com.jobi.entity.User;
import com.jobi.repository.WorkerProfileRepository;
import com.jobi.repository.UserRepository;

@Service
@RequiredArgsConstructor
public class WorkerProfileService {
    private final WorkerProfileBusiness business;

    public WorkerProfile createProfile(String email, WorkerProfileRequest request) {
        return business.createProfile(email, request);
    }

    public WorkerProfile getMyProfile(String email) {
        return business.getMyProfile(email);
    }

    public WorkerProfile updateProfile(String email, WorkerProfileRequest request) {
        return business.updateProfile(email, request);
    }

    public WorkerProfile findByUser(Long userId) {
        return business.findByUser(userId);
    }

}
