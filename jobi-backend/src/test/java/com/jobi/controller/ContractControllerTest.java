package com.jobi.controller;

import com.jobi.business.ContractBusiness;
import com.jobi.dto.request.ContractRequest;
import com.jobi.dto.request.ContractStatusRequest;
import com.jobi.dto.response.ContractResponse;
import com.jobi.service.ContractService;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.server.ResponseStatusException;

import jakarta.validation.Validation;
import jakarta.validation.Validator;
import jakarta.validation.ValidatorFactory;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ContractControllerTest {

    private static final String EMAIL = "usuario@jobi.test";
    private static final Long CONTRACT_ID = 1L;
    private static final Long APPLICATION_ID = 10L;

    @Mock
    private ContractBusiness business;

    @Mock
    private UserDetails userDetails;

    private ContractController controller;

    private ContractRequest request;
    private ContractResponse response;

    @BeforeEach
    void setUp() {

        ContractService service = new ContractService(business);

        controller = new ContractController(service);

        request = ContractRequest.builder()
                .applicationId(APPLICATION_ID)
                .startDate(LocalDate.of(2027, 1, 1))
                .endDate(LocalDate.of(2027, 6, 30))
                .salary(new BigDecimal("1500.00"))
                .conditions("Contrato laboral de prueba")
                .build();

        response = ContractResponse.builder()
                .id(CONTRACT_ID)
                .applicationId(APPLICATION_ID)
                .workerId(2L)
                .workerFirstName("Carlos")
                .workerLastName("Quispe")
                .jobOfferId(5L)
                .jobTitle("Desarrollador de software")
                .companyName("Empresa de prueba")
                .startDate(request.getStartDate())
                .endDate(request.getEndDate())
                .salary(request.getSalary())
                .conditions(request.getConditions())
                .status("ACTIVO")
                .build();
    }

    private void mockAuthenticatedUser() {
        when(userDetails.getUsername()).thenReturn(EMAIL);
    }

    @Test
    void shouldCreateContract() {

        mockAuthenticatedUser();

        when(business.createContract(EMAIL, request))
                .thenReturn(response);

        ContractResponse result =
                controller.createContract(userDetails, request);

        assertNotNull(result);
        assertEquals(CONTRACT_ID, result.getId());
        assertEquals(APPLICATION_ID, result.getApplicationId());
        assertEquals("ACTIVO", result.getStatus());
        assertEquals(new BigDecimal("1500.00"), result.getSalary());

        verify(business).createContract(EMAIL, request);
    }

    @Test
    void shouldListContracts() {

        mockAuthenticatedUser();

        when(business.listContracts(EMAIL))
                .thenReturn(List.of(response));

        ResponseEntity<List<ContractResponse>> result =
                controller.listContracts(userDetails);

        assertEquals(HttpStatus.OK, result.getStatusCode());
        assertNotNull(result.getBody());
        assertEquals(1, result.getBody().size());
        assertSame(response, result.getBody().get(0));

        verify(business).listContracts(EMAIL);
    }

    @Test
    void shouldReturnEmptyContractList() {

        mockAuthenticatedUser();

        when(business.listContracts(EMAIL))
                .thenReturn(List.of());

        ResponseEntity<List<ContractResponse>> result =
                controller.listContracts(userDetails);

        assertEquals(HttpStatus.OK, result.getStatusCode());
        assertNotNull(result.getBody());
        assertTrue(result.getBody().isEmpty());

        verify(business).listContracts(EMAIL);
    }

    @Test
    void shouldListMyWorkerContracts() {

        mockAuthenticatedUser();

        when(business.listMyWorkerContracts(EMAIL))
                .thenReturn(List.of(response));

        ResponseEntity<List<ContractResponse>> result =
                controller.listMyWorkerContracts(userDetails);

        assertEquals(HttpStatus.OK, result.getStatusCode());
        assertNotNull(result.getBody());
        assertEquals(1, result.getBody().size());
        assertEquals(2L, result.getBody().get(0).getWorkerId());

        verify(business).listMyWorkerContracts(EMAIL);
    }

    @Test
    void shouldReturnEmptyWorkerContracts() {

        mockAuthenticatedUser();

        when(business.listMyWorkerContracts(EMAIL))
                .thenReturn(List.of());

        ResponseEntity<List<ContractResponse>> result =
                controller.listMyWorkerContracts(userDetails);

        assertEquals(HttpStatus.OK, result.getStatusCode());
        assertNotNull(result.getBody());
        assertTrue(result.getBody().isEmpty());

        verify(business).listMyWorkerContracts(EMAIL);
    }

    @Test
    void shouldListMyEmployerContracts() {

        mockAuthenticatedUser();

        when(business.listMyEmployerContracts(EMAIL))
                .thenReturn(List.of(response));

        ResponseEntity<List<ContractResponse>> result =
                controller.listMyEmployerContracts(userDetails);

        assertEquals(HttpStatus.OK, result.getStatusCode());
        assertNotNull(result.getBody());
        assertEquals(1, result.getBody().size());

        assertEquals(
                "Empresa de prueba",
                result.getBody().get(0).getCompanyName());

        verify(business).listMyEmployerContracts(EMAIL);
    }

    @Test
    void shouldReturnEmptyEmployerContracts() {

        mockAuthenticatedUser();

        when(business.listMyEmployerContracts(EMAIL))
                .thenReturn(List.of());

        ResponseEntity<List<ContractResponse>> result =
                controller.listMyEmployerContracts(userDetails);

        assertEquals(HttpStatus.OK, result.getStatusCode());
        assertNotNull(result.getBody());
        assertTrue(result.getBody().isEmpty());

        verify(business).listMyEmployerContracts(EMAIL);
    }

    @Test
    void shouldFindContractById() {

        mockAuthenticatedUser();

        when(business.findById(EMAIL, CONTRACT_ID))
                .thenReturn(response);

        ResponseEntity<ContractResponse> result =
                controller.findById(userDetails, CONTRACT_ID);

        assertEquals(HttpStatus.OK, result.getStatusCode());
        assertNotNull(result.getBody());
        assertEquals(CONTRACT_ID, result.getBody().getId());

        verify(business).findById(EMAIL, CONTRACT_ID);
    }

    @Test
    void shouldFindContractByApplication() {

        mockAuthenticatedUser();

        when(business.findByApplication(EMAIL, APPLICATION_ID))
                .thenReturn(response);

        ResponseEntity<ContractResponse> result =
                controller.findByApplication(
                        userDetails, APPLICATION_ID);

        assertEquals(HttpStatus.OK, result.getStatusCode());
        assertNotNull(result.getBody());

        assertEquals(
                APPLICATION_ID,
                result.getBody().getApplicationId());

        verify(business)
                .findByApplication(EMAIL, APPLICATION_ID);
    }

    @Test
    void shouldUpdateContractStatusToActive() {

        mockAuthenticatedUser();

        ContractStatusRequest statusRequest =
                new ContractStatusRequest("ACTIVO");

        when(business.updateStatus(
                EMAIL, CONTRACT_ID, "ACTIVO"))
                .thenReturn(response);

        ResponseEntity<ContractResponse> result =
                controller.updateStatus(
                        userDetails, CONTRACT_ID, statusRequest);

        assertEquals(HttpStatus.OK, result.getStatusCode());
        assertNotNull(result.getBody());
        assertEquals("ACTIVO", result.getBody().getStatus());

        verify(business)
                .updateStatus(EMAIL, CONTRACT_ID, "ACTIVO");
    }

    @Test
    void shouldUpdateContractStatusToFinished() {

        mockAuthenticatedUser();

        ContractStatusRequest statusRequest =
                new ContractStatusRequest("FINALIZADO");

        response.setStatus("FINALIZADO");

        when(business.updateStatus(
                EMAIL, CONTRACT_ID, "FINALIZADO"))
                .thenReturn(response);

        ResponseEntity<ContractResponse> result =
                controller.updateStatus(
                        userDetails, CONTRACT_ID, statusRequest);

        assertEquals(HttpStatus.OK, result.getStatusCode());
        assertNotNull(result.getBody());
        assertEquals("FINALIZADO", result.getBody().getStatus());

        verify(business)
                .updateStatus(EMAIL, CONTRACT_ID, "FINALIZADO");
    }

    @Test
    void shouldUpdateContractStatusToCancelled() {

        mockAuthenticatedUser();

        ContractStatusRequest statusRequest =
                new ContractStatusRequest("CANCELADO");

        response.setStatus("CANCELADO");

        when(business.updateStatus(
                EMAIL, CONTRACT_ID, "CANCELADO"))
                .thenReturn(response);

        ResponseEntity<ContractResponse> result =
                controller.updateStatus(
                        userDetails, CONTRACT_ID, statusRequest);

        assertEquals(HttpStatus.OK, result.getStatusCode());
        assertNotNull(result.getBody());
        assertEquals("CANCELADO", result.getBody().getStatus());

        verify(business)
                .updateStatus(EMAIL, CONTRACT_ID, "CANCELADO");
    }

    @Test
    void shouldPropagateContractNotFound() {

        mockAuthenticatedUser();

        when(business.findById(EMAIL, CONTRACT_ID))
                .thenThrow(new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Contrato no encontrado"));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> controller.findById(
                        userDetails, CONTRACT_ID));

        assertEquals(
                HttpStatus.NOT_FOUND,
                exception.getStatusCode());

        verify(business).findById(EMAIL, CONTRACT_ID);
    }

    @Test
    void shouldPropagateDuplicateContractConflict() {

        mockAuthenticatedUser();

        when(business.createContract(EMAIL, request))
                .thenThrow(new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Ya existe un contrato"));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> controller.createContract(
                        userDetails, request));

        assertEquals(
                HttpStatus.CONFLICT,
                exception.getStatusCode());

        verify(business).createContract(EMAIL, request);
    }

    @Test
    void shouldPropagateForbiddenAccess() {

        mockAuthenticatedUser();

        when(business.findById(EMAIL, CONTRACT_ID))
                .thenThrow(new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "Acceso no permitido"));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> controller.findById(
                        userDetails, CONTRACT_ID));

        assertEquals(
                HttpStatus.FORBIDDEN,
                exception.getStatusCode());
    }

    @Test
    void shouldPropagateInvalidStatusTransition() {

        mockAuthenticatedUser();

        ContractStatusRequest statusRequest =
                new ContractStatusRequest("ACTIVO");

        when(business.updateStatus(
                EMAIL, CONTRACT_ID, "ACTIVO"))
                .thenThrow(new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Transicion de estado no permitida"));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> controller.updateStatus(
                        userDetails, CONTRACT_ID, statusRequest));

        assertEquals(
                HttpStatus.CONFLICT,
                exception.getStatusCode());
    }

    private <T> void assertInvalidProperty(
            T object, String property) {

        try (ValidatorFactory factory =
                     Validation.buildDefaultValidatorFactory()) {

            Validator validator = factory.getValidator();

            assertTrue(
                    validator.validate(object)
                            .stream()
                            .anyMatch(violation ->
                                    violation.getPropertyPath()
                                            .toString()
                                            .equals(property)),
                    "Se esperaba una violacion en " + property);
        }
    }

    @Test
    void shouldAcceptValidContractRequest() {

        try (ValidatorFactory factory =
                     Validation.buildDefaultValidatorFactory()) {

            assertTrue(
                    factory.getValidator()
                            .validate(request)
                            .isEmpty());
        }
    }

    @Test
    void shouldRejectMissingApplicationId() {

        request.setApplicationId(null);

        assertInvalidProperty(request, "applicationId");
    }

    @Test
    void shouldRejectNegativeApplicationId() {

        request.setApplicationId(-1L);

        assertInvalidProperty(request, "applicationId");
    }

    @Test
    void shouldRejectMissingStartDate() {

        request.setStartDate(null);

        assertInvalidProperty(request, "startDate");
    }

    @Test
    void shouldRejectMissingSalary() {

        request.setSalary(null);

        assertInvalidProperty(request, "salary");
    }

    @Test
    void shouldRejectZeroSalary() {

        request.setSalary(BigDecimal.ZERO);

        assertInvalidProperty(request, "salary");
    }

    @Test
    void shouldRejectNegativeSalary() {

        request.setSalary(new BigDecimal("-100.00"));

        assertInvalidProperty(request, "salary");
    }

    @Test
    void shouldRejectSalaryWithTooManyDecimals() {

        request.setSalary(new BigDecimal("1500.123"));

        assertInvalidProperty(request, "salary");
    }

    @Test
    void shouldRejectSalaryWithTooManyIntegerDigits() {

        request.setSalary(new BigDecimal("100000000.00"));

        assertInvalidProperty(request, "salary");
    }

    @Test
    void shouldRejectExcessiveConditionsLength() {

        request.setConditions("A".repeat(5001));

        assertInvalidProperty(request, "conditions");
    }

    @Test
    void shouldRejectNullStatus() {

        ContractStatusRequest statusRequest =
                new ContractStatusRequest(null);

        assertInvalidProperty(statusRequest, "status");
    }

    @Test
    void shouldRejectBlankStatus() {

        ContractStatusRequest statusRequest =
                new ContractStatusRequest("");

        assertInvalidProperty(statusRequest, "status");
    }

    @Test
    void shouldRejectInvalidStatus() {

        ContractStatusRequest statusRequest =
                new ContractStatusRequest("PENDIENTE");

        assertInvalidProperty(statusRequest, "status");
    }

    @Test
    void shouldAcceptValidContractStatuses() {

        try (ValidatorFactory factory =
                     Validation.buildDefaultValidatorFactory()) {

            Validator validator = factory.getValidator();

            for (String status :
                    List.of("ACTIVO", "FINALIZADO", "CANCELADO")) {

                ContractStatusRequest statusRequest =
                        new ContractStatusRequest(status);

                assertTrue(
                        validator.validate(statusRequest).isEmpty());
            }
        }
    }
}