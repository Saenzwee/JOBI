package com.jobi.controller;

import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import com.jobi.exception.GlobalExceptionHandler;
import com.jobi.service.AuthService;
import com.jobi.service.UserService;

class FormValidationHttpTest {

    private MockMvc mvc;
    private AuthService authService;
    private UserService userService;

    @BeforeEach
    void setUp() {
        authService = mock(AuthService.class);
        userService = mock(UserService.class);
        mvc = MockMvcBuilders.standaloneSetup(new AuthController(authService, userService))
                .setControllerAdvice(new GlobalExceptionHandler()).build();
    }

    @Test
    void rejectsInvalidRegistrationBeforeCallingService() throws Exception {
        mvc.perform(post("/api/auth/register").contentType(APPLICATION_JSON)
                .content("""
                    {"firstName":" Carlos1","lastName":"Quispe",
                     "email":"persona@example.com","password":"Password123",
                     "phone":"ABC1234","accountType":"TRABAJADOR"}
                    """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));
        verifyNoInteractions(authService, userService);
    }

    @Test
    void rejectsOversizedPasswordBeforeAuthentication() throws Exception {
        String body = """
                {"email":"persona@example.com","password":"%s"}
                """.formatted("ñ".repeat(37));
        mvc.perform(post("/api/auth/login").contentType(APPLICATION_JSON)
                .content(body))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));
        verifyNoInteractions(authService, userService);
    }

    @Test
    void rejectsMalformedJsonBeforeAuthentication() throws Exception {
        mvc.perform(post("/api/auth/login").contentType(APPLICATION_JSON)
                .content("{\"email\":"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));
        verifyNoInteractions(authService, userService);
    }
}
