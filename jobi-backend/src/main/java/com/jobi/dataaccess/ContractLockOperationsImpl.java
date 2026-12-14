package com.jobi.dataaccess;

import java.util.Optional;

import org.springframework.stereotype.Repository;

import com.jobi.entity.Contract;
import com.jobi.repository.ContractLockOperations;

import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import lombok.RequiredArgsConstructor;

@Repository
@RequiredArgsConstructor
public class ContractLockOperationsImpl implements ContractLockOperations {

    private final EntityManager entityManager;

    @Override
    public Optional<Contract> findForUpdate(Long id) {
        Contract contract = entityManager.find(
                Contract.class,
                id,
                LockModeType.PESSIMISTIC_WRITE);

        return Optional.ofNullable(contract);
    }
}
