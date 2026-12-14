package com.jobi.controller;

import com.jobi.dto.request.ApplicationRequest;
import com.jobi.dto.response.ApplicationCvDownload;
import com.jobi.entity.Application;
import com.jobi.entity.EmploymentType;
import com.jobi.exception.GlobalExceptionHandler;
import com.jobi.service.ApplicationService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.core.MethodParameter;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.web.bind.support.WebDataBinderFactory;
import org.springframework.web.context.request.NativeWebRequest;
import org.springframework.web.method.support.HandlerMethodArgumentResolver;
import org.springframework.web.method.support.ModelAndViewContainer;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import java.util.List;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class ApplicationControllerTest {
    private static final String BASE = "/api/applications";
    private static final String EMAIL = "trabajador@example.com";
    private static final String JSON = "{\"jobOfferId\":2,\"message\":\"Postulacion\"}";
    private ApplicationService service;
    private Application application;
    private MockMvc mvc;

    @BeforeEach
    void setUp() {
        service = mock(ApplicationService.class);
        application = mock(Application.class, RETURNS_DEEP_STUBS);
        when(application.getId()).thenReturn(1L);
        when(application.getWorker().getId()).thenReturn(3L);
        when(application.getWorker().getUser().getName()).thenReturn("Carlos");
        when(application.getWorker().getUser().getLastName()).thenReturn("Quispe");
        when(application.getWorker().getOccupation()).thenReturn("Programador");
        when(application.getJobOffer().getId()).thenReturn(2L);
        when(application.getJobOffer().getTitle()).thenReturn("Desarrollador");
        when(application.getJobOffer().getEmployer().getCompanyName()).thenReturn("Empresa JOBI");
        when(application.getJobOffer().getEmploymentType()).thenReturn(EmploymentType.INFORMAL);
        when(application.getCvDocument()).thenReturn(null);
        when(application.getStatus()).thenReturn("PENDIENTE");
        UserDetails principal = User.withUsername(EMAIL).password("test").roles("TRABAJADOR").build();
        mvc = MockMvcBuilders.standaloneSetup(new ApplicationController(service))
                .setControllerAdvice(new GlobalExceptionHandler())
                .setCustomArgumentResolvers(new HandlerMethodArgumentResolver() {
                    @Override public boolean supportsParameter(MethodParameter parameter) {
                        return parameter.hasParameterAnnotation(AuthenticationPrincipal.class);
                    }
                    @Override public Object resolveArgument(MethodParameter parameter, ModelAndViewContainer container,
                            NativeWebRequest request, WebDataBinderFactory factory) {
                        return principal;
                    }
                }).build();
    }

    @Test void createsJsonApplication() throws Exception {
        when(service.createApplication(eq(EMAIL), any(ApplicationRequest.class), isNull())).thenReturn(application);
        mvc.perform(post(BASE).contentType("application/json").content(JSON))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.id").value(1))
                .andExpect(jsonPath("$.workerFirstName").value("Carlos"))
                .andExpect(jsonPath("$.cvAvailable").value(false));
        verify(service).createApplication(eq(EMAIL), argThat(r -> Long.valueOf(2).equals(r.getJobOfferId())), isNull());
    }

    private MockMultipartFile requestPart() {
        return new MockMultipartFile("request", "", "application/json", JSON.getBytes(java.nio.charset.StandardCharsets.UTF_8));
    }
    private MockMultipartFile cvPart() {
        return new MockMultipartFile("cv", "cv.pdf", "application/pdf", new byte[]{1,2,3});
    }

    @Test void createsMultipartWithCv() throws Exception {
        Application withCv = mock(Application.class, RETURNS_DEEP_STUBS);
        when(withCv.getId()).thenReturn(1L);
        when(withCv.getCvDocument().getOriginalFilename()).thenReturn("cv.pdf");
        when(service.createApplication(eq(EMAIL), any(ApplicationRequest.class), any())).thenReturn(withCv);
        mvc.perform(multipart(BASE).file(requestPart()).file(cvPart()))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.cvAvailable").value(true))
                .andExpect(jsonPath("$.cvFileName").value("cv.pdf"));
        verify(service).createApplication(eq(EMAIL), any(ApplicationRequest.class), argThat(f -> "cv.pdf".equals(f.getOriginalFilename())));
    }
    @Test void createsMultipartWithoutCv() throws Exception {
        when(service.createApplication(eq(EMAIL), any(ApplicationRequest.class), isNull())).thenReturn(application);
        mvc.perform(multipart(BASE).file(requestPart())).andExpect(status().isCreated())
                .andExpect(jsonPath("$.cvAvailable").value(false));
    }
    @Test void listsMine() throws Exception {
        when(service.listMyApplications(EMAIL)).thenReturn(List.of(application));
        mvc.perform(get(BASE + "/me")).andExpect(status().isOk()).andExpect(jsonPath("$[0].id").value(1));
        verify(service).listMyApplications(EMAIL);
    }
    @Test void listsEmptyMine() throws Exception {
        when(service.listMyApplications(EMAIL)).thenReturn(List.of());
        mvc.perform(get(BASE + "/me")).andExpect(status().isOk()).andExpect(content().json("[]"));
    }
    @Test void findsMine() throws Exception {
        when(service.findMyApplication(EMAIL, 1L)).thenReturn(application);
        mvc.perform(get(BASE + "/me/1")).andExpect(status().isOk()).andExpect(jsonPath("$.id").value(1));
        verify(service).findMyApplication(EMAIL, 1L);
    }
    @Test void cancelsMine() throws Exception {
        when(service.cancelMyApplication(EMAIL, 1L)).thenReturn(application);
        when(application.getStatus()).thenReturn("CANCELADA");
        mvc.perform(patch(BASE + "/me/1/cancel")).andExpect(status().isOk()).andExpect(jsonPath("$.status").value("CANCELADA"));
        verify(service).cancelMyApplication(EMAIL, 1L);
    }
    @Test void replacesCv() throws Exception {
        when(service.replaceMyApplicationCv(eq(EMAIL), eq(1L), any())).thenReturn(application);
        mvc.perform(multipart(BASE + "/me/1/cv").file(cvPart()).with(r -> {r.setMethod("PUT"); return r;}))
                .andExpect(status().isOk()).andExpect(jsonPath("$.id").value(1));
        verify(service).replaceMyApplicationCv(eq(EMAIL), eq(1L), any());
    }
    @Test void listsAll() throws Exception {
        when(service.listApplications()).thenReturn(List.of(application));
        mvc.perform(get(BASE)).andExpect(status().isOk()).andExpect(jsonPath("$[0].id").value(1));
        verify(service).listApplications();
    }
    @Test void findsById() throws Exception {
        when(service.findById(1L)).thenReturn(application);
        mvc.perform(get(BASE + "/1")).andExpect(status().isOk()).andExpect(jsonPath("$.jobTitle").value("Desarrollador"));
        verify(service).findById(1L);
    }
    @Test void listsByWorker() throws Exception {
        when(service.listByWorker(3L)).thenReturn(List.of(application));
        mvc.perform(get(BASE + "/worker/3")).andExpect(status().isOk()).andExpect(jsonPath("$[0].workerId").value(3));
        verify(service).listByWorker(3L);
    }
    @Test void listsByOffer() throws Exception {
        when(service.listByAuthorizedJobOffer(EMAIL, 2L)).thenReturn(List.of(application));
        mvc.perform(get(BASE + "/job-offer/2")).andExpect(status().isOk()).andExpect(jsonPath("$[0].jobOfferId").value(2));
        verify(service).listByAuthorizedJobOffer(EMAIL, 2L);
    }
    @Test void listsByStatus() throws Exception {
        when(service.listByStatus("PENDIENTE")).thenReturn(List.of(application));
        mvc.perform(get(BASE + "/status/PENDIENTE")).andExpect(status().isOk()).andExpect(jsonPath("$[0].status").value("PENDIENTE"));
        verify(service).listByStatus("PENDIENTE");
    }
    @Test void updatesStatus() throws Exception {
        when(service.updateStatus(EMAIL, 1L, "ACEPTADA")).thenReturn(application);
        when(application.getStatus()).thenReturn("ACEPTADA");
        mvc.perform(put(BASE + "/1/status").contentType("application/json").content("{\"status\":\"ACEPTADA\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("ACEPTADA"));
        verify(service).updateStatus(EMAIL, 1L, "ACEPTADA");
    }
    @Test void downloadsCv() throws Exception {
        byte[] pdf = {37,80,68,70};
        when(service.downloadCv(EMAIL, 1L)).thenReturn(new ApplicationCvDownload(pdf, "cv.pdf", pdf.length));
        mvc.perform(get(BASE + "/1/cv")).andExpect(status().isOk())
                .andExpect(content().contentType("application/pdf"))
                .andExpect(header().string("Cache-Control", "no-store"))
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andExpect(header().exists("Content-Disposition"))
                .andExpect(header().string("Content-Length", "4"))
                .andExpect(content().bytes(pdf));
        verify(service).downloadCv(EMAIL, 1L);
    }
    @Test void rejectsMissingOffer() throws Exception {
        mvc.perform(post(BASE).contentType("application/json").content("{}")).andExpect(status().isBadRequest());
        verifyNoInteractions(service);
    }
    @Test void rejectsNegativeOffer() throws Exception {
        mvc.perform(post(BASE).contentType("application/json").content("{\"jobOfferId\":-1}" )).andExpect(status().isBadRequest());
        verifyNoInteractions(service);
    }
    @Test void rejectsInvalidStatus() throws Exception {
        mvc.perform(put(BASE + "/1/status").contentType("application/json").content("{\"status\":\"INVALIDO\"}"))
                .andExpect(status().isBadRequest());
        verifyNoInteractions(service);
    }
    @Test void rejectsInvalidId() throws Exception {
        mvc.perform(get(BASE + "/abc")).andExpect(status().isBadRequest());
        verifyNoInteractions(service);
    }
    @Test void returnsConflict() throws Exception {
        when(service.createApplication(eq(EMAIL), any(ApplicationRequest.class), isNull()))
                .thenThrow(new IllegalArgumentException("Postulacion duplicada"));
        mvc.perform(post(BASE).contentType("application/json").content(JSON)).andExpect(status().isConflict());
    }
}
