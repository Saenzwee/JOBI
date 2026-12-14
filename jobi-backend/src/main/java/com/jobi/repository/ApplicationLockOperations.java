package com.jobi.repository;

import java.util.Optional;

import com.jobi.entity.Application;

public interface ApplicationLockOperations {

    Optional<Application> findForUpdate(Long id);
}
