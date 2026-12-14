package com.jobi.service;

import com.jobi.business.ContractBusiness;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import java.util.List;
import java.util.Objects;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import com.jobi.dto.request.ContractRequest;
import com.jobi.dto.response.ContractResponse;
import com.jobi.entity.Contract;
import com.jobi.entity.Application;
import com.jobi.entity.User;
import com.jobi.repository.ContractRepository;
import com.jobi.repository.ApplicationRepository;
import com.jobi.repository.UserRepository;

@Service
@RequiredArgsConstructor
public class ContractService {
    private final ContractBusiness business;

    public ContractResponse createContract(String email, ContractRequest request) {
        return business.createContract(email, request);
    }

    public List<ContractResponse> listContracts(String email) {
        return business.listContracts(email);
    }

    public List<ContractResponse> listMyWorkerContracts(String email) {
        return business.listMyWorkerContracts(email);
    }

    public List<ContractResponse> listMyEmployerContracts(String email) {
        return business.listMyEmployerContracts(email);
    }

    public ContractResponse findById(String email, Long id) {
        return business.findById(email, id);
    }

    public ContractResponse findByApplication(String email, Long applicationId) {
        return business.findByApplication(email, applicationId);
    }

    public ContractResponse updateStatus(String email, Long id, String status) {
        return business.updateStatus(email, id, status);
    }

}
