package com.jobi.controller;

import com.jobi.business.JobOfferBusiness;
import com.jobi.dto.request.JobOfferRequest;
import com.jobi.dto.request.JobOfferSearchRequest;
import com.jobi.dto.request.JobOfferUpdateRequest;
import com.jobi.entity.EmployerProfile;
import com.jobi.entity.EmploymentType;
import com.jobi.entity.JobOffer;
import com.jobi.service.JobOfferService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.core.MethodParameter;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.User;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.bind.support.WebDataBinderFactory;
import org.springframework.web.context.request.NativeWebRequest;
import org.springframework.web.method.support.HandlerMethodArgumentResolver;
import org.springframework.web.method.support.ModelAndViewContainer;
import java.math.BigDecimal;
import java.util.List;
import static org.mockito.Mockito.*;
import static org.mockito.ArgumentMatchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import static org.springframework.http.MediaType.APPLICATION_JSON;

class JobOfferControllerTest {
    private static final String BASE = "/api/job-offers";
    private static final String EMAIL = "empleador@example.com";
    private static final String BODY = """
        {"employerId":2,"title":"Programador","description":"Desarrollo web",
         "category":"Tecnologia","location":"Abancay","modality":"PRESENCIAL",
         "employmentType":"FORMAL","salary":1500,"salaryType":"MENSUAL"}
        """;
    private JobOfferBusiness business;
    private MockMvc mvc;
    private JobOffer offer;

    @BeforeEach
    void preparar() {
        business = mock(JobOfferBusiness.class);
        EmployerProfile employer = mock(EmployerProfile.class);
        when(employer.getId()).thenReturn(2L);
        when(employer.getCompanyName()).thenReturn("Empresa JOBI");
        offer = JobOffer.builder().id(1L).employer(employer)
                .title("Programador").description("Desarrollo web")
                .category("Tecnologia").location("Abancay").modality("PRESENCIAL")
                .employmentType(EmploymentType.FORMAL).salary(new BigDecimal("1500"))
                .salaryType("MENSUAL").status("ACTIVA").build();
        mvc = MockMvcBuilders.standaloneSetup(new JobOfferController(new JobOfferService(business)))
                .setCustomArgumentResolvers(new HandlerMethodArgumentResolver() {
                    @Override
                    public boolean supportsParameter(MethodParameter parameter) {
                        return parameter.hasParameterAnnotation(AuthenticationPrincipal.class);
                    }
                    @Override
                    public Object resolveArgument(MethodParameter parameter, ModelAndViewContainer container,
                            NativeWebRequest request, WebDataBinderFactory factory) {
                        return User.withUsername(EMAIL).password("test").roles("EMPLEADOR").build();
                    }
                }).build();
    }

    @Test
    void publicarOferta() throws Exception {
        when(business.createJobOffer(eq(EMAIL), any(JobOfferRequest.class))).thenReturn(offer);
        mvc.perform(post(BASE).contentType(APPLICATION_JSON).content(BODY))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.id").value(1))
                .andExpect(jsonPath("$.employerId").value(2))
                .andExpect(jsonPath("$.companyName").value("Empresa JOBI"))
                .andExpect(jsonPath("$.employmentType").value("FORMAL"));
        verify(business).createJobOffer(eq(EMAIL), argThat(r -> "Programador".equals(r.getTitle())));
    }

    @Test
    void editarOferta() throws Exception {
        offer.setTitle("Analista");
        when(business.updateJobOffer(eq(EMAIL), eq(1L), any(JobOfferUpdateRequest.class))).thenReturn(offer);
        mvc.perform(put(BASE + "/1").contentType(APPLICATION_JSON).content("""
            {"title":"Analista","description":"Desarrollo web","category":"Tecnologia",
             "location":"Abancay","modality":"PRESENCIAL","salary":1500}
            """ )).andExpect(status().isOk()).andExpect(jsonPath("$.title").value("Analista"));
        verify(business).updateJobOffer(eq(EMAIL), eq(1L), argThat(r -> "Analista".equals(r.getTitle())));
    }

    @Test
    void cambiarTipoEmpleo() throws Exception {
        offer.setEmploymentType(EmploymentType.INFORMAL);
        when(business.updateEmploymentType(EMAIL, 1L, EmploymentType.INFORMAL)).thenReturn(offer);
        mvc.perform(patch(BASE + "/1/employment-type").contentType(APPLICATION_JSON)
                .content("{\"employmentType\":\"INFORMAL\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.employmentType").value("INFORMAL"));
        verify(business).updateEmploymentType(EMAIL, 1L, EmploymentType.INFORMAL);
    }

    @ParameterizedTest
    @ValueSource(strings = {"ACTIVA", "PAUSADA", "CERRADA"})
    void cambiarEstado(String estado) throws Exception {
        offer.setStatus(estado);
        when(business.updateStatus(EMAIL, 1L, estado)).thenReturn(offer);
        mvc.perform(patch(BASE + "/1/status").contentType(APPLICATION_JSON)
                .content("{\"status\":\"" + estado + "\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.status").value(estado));
        verify(business).updateStatus(EMAIL, 1L, estado);
    }

    @Test
    void eliminarOferta() throws Exception {
        mvc.perform(delete(BASE + "/1")).andExpect(status().isNoContent());
        verify(business).deleteJobOffer(EMAIL, 1L);
    }

    @Test
    void listarOfertas() throws Exception {
        when(business.listJobOffers()).thenReturn(List.of(offer));
        mvc.perform(get(BASE)).andExpect(status().isOk()).andExpect(jsonPath("$[0].id").value(1));
        verify(business).listJobOffers();
    }

    @Test
    void listarActivas() throws Exception {
        when(business.listActiveJobOffers()).thenReturn(List.of(offer));
        mvc.perform(get(BASE + "/active")).andExpect(status().isOk()).andExpect(jsonPath("$[0].status").value("ACTIVA"));
        verify(business).listActiveJobOffers();
    }

    @Test
    void buscarOfertas() throws Exception {
        when(business.searchActiveJobOffers(any(JobOfferSearchRequest.class))).thenReturn(List.of(offer));
        mvc.perform(get(BASE + "/search").param("keyword", "Programador").param("minSalary", "1000"))
                .andExpect(status().isOk()).andExpect(jsonPath("$[0].title").value("Programador"));
        verify(business).searchActiveJobOffers(argThat(r -> "Programador".equals(r.getKeyword())
                && new BigDecimal("1000").compareTo(r.getMinSalary()) == 0));
    }

    @Test
    void consultarPorId() throws Exception {
        when(business.findById(1L)).thenReturn(offer);
        mvc.perform(get(BASE + "/1")).andExpect(status().isOk()).andExpect(jsonPath("$.id").value(1));
        verify(business).findById(1L);
    }

    @Test
    void consultarPorCategoria() throws Exception {
        when(business.findByCategory("Tecnologia")).thenReturn(List.of(offer));
        mvc.perform(get(BASE + "/category/Tecnologia")).andExpect(status().isOk())
                .andExpect(jsonPath("$[0].category").value("Tecnologia"));
        verify(business).findByCategory("Tecnologia");
    }

    @Test
    void consultarPorUbicacion() throws Exception {
        when(business.findByLocation("Abancay")).thenReturn(List.of(offer));
        mvc.perform(get(BASE + "/location/Abancay")).andExpect(status().isOk())
                .andExpect(jsonPath("$[0].location").value("Abancay"));
        verify(business).findByLocation("Abancay");
    }

    @Test
    void consultarPorEmpleador() throws Exception {
        when(business.listByEmployer(2L)).thenReturn(List.of(offer));
        mvc.perform(get(BASE + "/employer/2")).andExpect(status().isOk())
                .andExpect(jsonPath("$[0].employerId").value(2));
        verify(business).listByEmployer(2L);
    }

    @Test
    void listaVacia() throws Exception {
        when(business.listJobOffers()).thenReturn(List.of());
        mvc.perform(get(BASE)).andExpect(status().isOk()).andExpect(jsonPath("$").isEmpty());
    }

    @Test
    void rechazarOfertaIncompleta() throws Exception {
        mvc.perform(post(BASE).contentType(APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest());
        verifyNoInteractions(business);
    }

    @Test
    void rechazarEdicionIncompleta() throws Exception {
        mvc.perform(put(BASE + "/1").contentType(APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest());
        verifyNoInteractions(business);
    }

    @Test
    void rechazarEstadoInvalido() throws Exception {
        mvc.perform(patch(BASE + "/1/status").contentType(APPLICATION_JSON).content("{\"status\":\"INVALIDO\"}"))
                .andExpect(status().isBadRequest());
        verifyNoInteractions(business);
    }

    @Test
    void rechazarTipoAusente() throws Exception {
        mvc.perform(patch(BASE + "/1/employment-type").contentType(APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest());
        verifyNoInteractions(business);
    }

    @Test
    void rechazarRangoSalarialInvalido() throws Exception {
        mvc.perform(get(BASE + "/search").param("minSalary", "2000").param("maxSalary", "1000"))
                .andExpect(status().isBadRequest());
        verifyNoInteractions(business);
    }

    @Test
    void rechazarFiltrosIncompatibles() throws Exception {
        mvc.perform(get(BASE + "/search").param("unclassified", "true").param("employmentType", "FORMAL"))
                .andExpect(status().isBadRequest());
        verifyNoInteractions(business);
    }
    @Test
    void rechazarOfertaConSalarioFueraDeRango() throws Exception {
        mvc.perform(post(BASE).contentType(APPLICATION_JSON)
                .content(BODY.replace("1500", "100000000")))
                .andExpect(status().isBadRequest());
        verifyNoInteractions(business);
    }

    @Test
    void rechazarOfertaConTituloInvalido() throws Exception {
        mvc.perform(post(BASE).contentType(APPLICATION_JSON)
                .content(BODY.replace("Programador", " 123 ")))
                .andExpect(status().isBadRequest());
        verifyNoInteractions(business);
    }

    @Test
    void rechazarOfertaConFechaDeFormatoInvalido() throws Exception {
        mvc.perform(post(BASE).contentType(APPLICATION_JSON)
                .content(BODY.replace("\"salaryType\":", "\"deadline\":\"no-es-fecha\",\"salaryType\":")))
                .andExpect(status().isBadRequest());
        verifyNoInteractions(business);
    }

}
