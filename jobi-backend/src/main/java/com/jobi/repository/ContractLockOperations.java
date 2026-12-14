package com.jobi.repository;

import java.util.Optional;

import com.jobi.entity.Contract;

public interface ContractLockOperations {

    Optional<Contract> findForUpdate(Long id);
}
