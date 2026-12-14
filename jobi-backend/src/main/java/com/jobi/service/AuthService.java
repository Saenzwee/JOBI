package com.jobi.service;

import com.jobi.business.AuthBusiness;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import com.jobi.dto.request.LoginRequest;
import com.jobi.dto.response.LoginResponse;
import com.jobi.entity.User;
import com.jobi.repository.UserRepository;
import com.jobi.security.JwtService;

@Service
@RequiredArgsConstructor
public class AuthService {
    private final AuthBusiness business;

    public LoginResponse login(LoginRequest request) {
        return business.login(request);
    }

}
