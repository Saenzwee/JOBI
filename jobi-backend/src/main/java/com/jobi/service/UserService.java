package com.jobi.service;

import com.jobi.business.UserBusiness;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import java.util.List;
import java.util.Set;
import org.springframework.security.crypto.password.PasswordEncoder;
import com.jobi.dto.request.UserRequest;
import com.jobi.entity.Role;
import com.jobi.entity.User;
import com.jobi.repository.RoleRepository;
import com.jobi.repository.UserRepository;

@Service
@RequiredArgsConstructor
public class UserService {
    private final UserBusiness business;

    public List<User> listUsers() {
        return business.listUsers();
    }

    public User findById(Long id) {
        return business.findById(id);
    }

    public User findByEmail(String email) {
        return business.findByEmail(email);
    }

    public boolean emailExists(String email) {
        return business.emailExists(email);
    }

    public User registerUser(UserRequest request) {
        return business.registerUser(request);
    }

}
