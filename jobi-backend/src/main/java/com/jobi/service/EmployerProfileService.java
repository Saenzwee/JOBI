package com.jobi.service;

import com.jobi.business.EmployerProfileBusiness;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import com.jobi.dto.request.EmployerProfileRequest;
import com.jobi.entity.EmployerProfile;
import com.jobi.entity.Role;
import com.jobi.entity.User;
import com.jobi.repository.EmployerProfileRepository;
import com.jobi.repository.RoleRepository;
import com.jobi.repository.UserRepository;

@Service
@RequiredArgsConstructor
public class EmployerProfileService {
    private final EmployerProfileBusiness business;

    public EmployerProfile createProfile(
            String email,
            EmployerProfileRequest request) {
        return business.createProfile(email, request);
    }

    public EmployerProfile findByUser(String email, Long userId) {
        return business.findByUser(email, userId);
    }

    public EmployerProfile updateProfile(
            String email,
            EmployerProfileRequest request) {
        return business.updateProfile(email, request);
    }

}
