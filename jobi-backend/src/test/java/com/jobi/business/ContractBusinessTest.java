package com.jobi.business;

import com.jobi.dto.request.ContractRequest;
import com.jobi.dto.response.ContractResponse;
import com.jobi.entity.*;
import com.jobi.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.mockito.ArgumentMatchers.any;

@ExtendWith(MockitoExtension.class)
class ContractBusinessTest {
    @Mock ContractRepository contracts;
    @Mock ApplicationRepository applications;
    @Mock UserRepository users;
    ContractBusiness business;
    Application application;
    Contract contract;
    ContractRequest request;
    private static final LocalDate START = LocalDate.of(2027, 1, 1);
    private static final BigDecimal SALARY = new BigDecimal("1500.00");

    @BeforeEach
    void setUp() {
        business = new ContractBusiness(contracts, applications, users);
        application = mock(Application.class, RETURNS_DEEP_STUBS);
        lenient().when(application.getId()).thenReturn(10L);
        lenient().when(application.getStatus()).thenReturn("ACEPTADA");
        lenient().when(application.getWorker().getId()).thenReturn(20L);
        lenient().when(application.getWorker().getUser().getId()).thenReturn(2L);
        lenient().when(application.getWorker().getUser().getName()).thenReturn("Ana");
        lenient().when(application.getWorker().getUser().getLastName()).thenReturn("Quispe");
        lenient().when(application.getJobOffer().getId()).thenReturn(30L);
        lenient().when(application.getJobOffer().getTitle()).thenReturn("Desarrollador");
        lenient().when(application.getJobOffer().getEmployer().getUser().getId()).thenReturn(1L);
        lenient().when(application.getJobOffer().getEmployer().getCompanyName()).thenReturn("JOBI Demo");
        contract = Contract.builder().id(40L).application(application).startDate(START)
                .endDate(START.plusDays(30)).salary(SALARY).conditions("Acuerdo")
                .status("PENDIENTE").createdAt(LocalDateTime.of(2026,12,14,9,0)).build();
        request = ContractRequest.builder().applicationId(10L).startDate(START)
                .endDate(START.plusDays(30)).salary(SALARY).conditions("  Acuerdo  ").build();
    }

    private void authenticate(String role, long id) {
        Role r = mock(Role.class);
        lenient().when(r.getName()).thenReturn(role);
        User user = mock(User.class);
        lenient().when(user.getId()).thenReturn(id);
        lenient().when(user.getActive()).thenReturn(true);
        lenient().when(user.getRoles()).thenReturn(Set.of(r));
        when(users.findByEmail("test@jobi.test")).thenReturn(Optional.of(user));
    }

    private void prepareCreation() {
        authenticate("EMPLEADOR", 1L);
        when(applications.findById(10L)).thenReturn(Optional.of(application));
    }

    private void assertStatus(HttpStatus status, org.junit.jupiter.api.function.Executable action) {
        assertEquals(status, assertThrows(ResponseStatusException.class, action).getStatusCode());
    }

    private void saveContract() {
        when(contracts.saveAndFlush(any(Contract.class))).thenAnswer(invocation -> invocation.getArgument(0));
    }

    @Test void createsPendingContractAndTrimsConditions() {
        prepareCreation();
        saveContract();
        ContractResponse response = business.createContract("test@jobi.test", request);
        assertEquals("PENDIENTE", response.getStatus());
        assertEquals("Acuerdo", response.getConditions());
        assertEquals(SALARY, response.getSalary());
        assertEquals(10L, response.getApplicationId());
        assertEquals(START, response.getStartDate());
        assertEquals(request.getEndDate(), response.getEndDate());
        verify(contracts).saveAndFlush(any(Contract.class));
    }

    @Test void allowsOpenEndedContractWithoutConditions() {
        prepareCreation();
        request.setEndDate(null);
        request.setConditions(null);
        saveContract();
        ContractResponse response = business.createContract("test@jobi.test", request);
        assertNull(response.getEndDate());
        assertNull(response.getConditions());
    }

    @Test void rejectsWorkerCreation() {
        authenticate("TRABAJADOR", 2L);
        assertStatus(HttpStatus.FORBIDDEN, () -> business.createContract("test@jobi.test", request));
        verifyNoInteractions(applications, contracts);
    }

    @Test void rejectsMissingApplication() {
        authenticate("EMPLEADOR", 1L);
        when(applications.findById(10L)).thenReturn(Optional.empty());
        assertStatus(HttpStatus.NOT_FOUND, () -> business.createContract("test@jobi.test", request));
    }

    @Test void rejectsOtherEmployer() {
        authenticate("EMPLEADOR", 99L);
        when(applications.findById(10L)).thenReturn(Optional.of(application));
        assertStatus(HttpStatus.NOT_FOUND, () -> business.createContract("test@jobi.test", request));
    }

    @Test void rejectsUnacceptedApplication() {
        prepareCreation();
        when(application.getStatus()).thenReturn("RECHAZADA");
        assertStatus(HttpStatus.CONFLICT, () -> business.createContract("test@jobi.test", request));
    }

    @Test void rejectsDuplicateContract() {
        prepareCreation();
        when(contracts.existsByApplicationId(10L)).thenReturn(true);
        assertStatus(HttpStatus.CONFLICT, () -> business.createContract("test@jobi.test", request));
        verify(contracts, never()).saveAndFlush(any(Contract.class));
    }

    @Test void rejectsEndBeforeStart() {
        prepareCreation();
        request.setEndDate(START.minusDays(1));
        assertStatus(HttpStatus.BAD_REQUEST, () -> business.createContract("test@jobi.test", request));
    }

    @Test void rejectsSelfContract() {
        prepareCreation();
        when(application.getWorker().getUser().getId()).thenReturn(1L);
        assertStatus(HttpStatus.CONFLICT, () -> business.createContract("test@jobi.test", request));
    }

    @Test void handlesDatabaseConflict() {
        prepareCreation();
        when(contracts.saveAndFlush(any(Contract.class))).thenThrow(new DataIntegrityViolationException("duplicate"));
        assertStatus(HttpStatus.CONFLICT, () -> business.createContract("test@jobi.test", request));
    }

    @Test void rejectsUnknownUser() {
        when(users.findByEmail("test@jobi.test")).thenReturn(Optional.empty());
        assertStatus(HttpStatus.UNAUTHORIZED, () -> business.listContracts("test@jobi.test"));
    }

    @Test void rejectsInactiveUser() {
        User inactive = mock(User.class);
        when(inactive.getActive()).thenReturn(false);
        when(users.findByEmail("test@jobi.test")).thenReturn(Optional.of(inactive));
        assertStatus(HttpStatus.FORBIDDEN, () -> business.listContracts("test@jobi.test"));
    }

    @Test void adminListsContracts() {
        authenticate("ADMIN", 3L);
        when(contracts.findAll()).thenReturn(List.of(contract));
        assertEquals(40L, business.listContracts("test@jobi.test").getFirst().getId());
    }

    @Test void nonAdminCannotListAll() {
        authenticate("EMPLEADOR", 1L);
        assertStatus(HttpStatus.FORBIDDEN, () -> business.listContracts("test@jobi.test"));
    }

    @Test void workerListsOwnContracts() {
        authenticate("TRABAJADOR", 2L);
        when(contracts.findByApplicationWorkerUserIdOrderByCreatedAtDesc(2L)).thenReturn(List.of(contract));
        assertEquals(40L, business.listMyWorkerContracts("test@jobi.test").getFirst().getId());
    }

    @Test void rejectsNonWorkerList() {
        authenticate("EMPLEADOR", 1L);
        assertStatus(HttpStatus.FORBIDDEN, () -> business.listMyWorkerContracts("test@jobi.test"));
    }

    @Test void employerListsOwnContracts() {
        authenticate("EMPLEADOR", 1L);
        when(contracts.findByApplicationJobOfferEmployerUserIdOrderByCreatedAtDesc(1L)).thenReturn(List.of(contract));
        assertEquals(40L, business.listMyEmployerContracts("test@jobi.test").getFirst().getId());
    }

    @Test void rejectsNonEmployerList() {
        authenticate("TRABAJADOR", 2L);
        assertStatus(HttpStatus.FORBIDDEN, () -> business.listMyEmployerContracts("test@jobi.test"));
    }

    @ParameterizedTest
    @CsvSource({"ADMIN,3", "TRABAJADOR,2", "EMPLEADOR,1"})
    void authorizedUserFindsContract(String role, long id) {
        authenticate(role, id);
        when(contracts.findById(40L)).thenReturn(Optional.of(contract));
        ContractResponse response = business.findById("test@jobi.test", 40L);
        assertEquals(40L, response.getId());
        assertEquals(20L, response.getWorkerId());
        assertEquals("Ana", response.getWorkerFirstName());
        assertEquals("Quispe", response.getWorkerLastName());
        assertEquals(30L, response.getJobOfferId());
        assertEquals("Desarrollador", response.getJobTitle());
        assertEquals("JOBI Demo", response.getCompanyName());
        assertEquals(contract.getCreatedAt(), response.getCreatedAt());
    }

    @ParameterizedTest
    @CsvSource({"TRABAJADOR,99", "EMPLEADOR,99"})
    void hidesContractFromOutsider(String role, long id) {
        authenticate(role, id);
        when(contracts.findById(40L)).thenReturn(Optional.of(contract));
        assertStatus(HttpStatus.NOT_FOUND, () -> business.findById("test@jobi.test", 40L));
    }

    @Test void rejectsMissingContract() {
        authenticate("ADMIN", 3L);
        when(contracts.findById(40L)).thenReturn(Optional.empty());
        assertStatus(HttpStatus.NOT_FOUND, () -> business.findById("test@jobi.test", 40L));
    }

    @Test void findsContractByApplication() {
        authenticate("TRABAJADOR", 2L);
        when(contracts.findByApplicationId(10L)).thenReturn(Optional.of(contract));
        assertEquals(40L, business.findByApplication("test@jobi.test", 10L).getId());
    }

    @Test void rejectsMissingContractByApplication() {
        authenticate("ADMIN", 3L);
        when(contracts.findByApplicationId(10L)).thenReturn(Optional.empty());
        assertStatus(HttpStatus.NOT_FOUND, () -> business.findByApplication("test@jobi.test", 10L));
    }

    @ParameterizedTest
    @CsvSource({"TRABAJADOR,2,PENDIENTE,ACTIVO", "TRABAJADOR,2,PENDIENTE,CANCELADO",
        "EMPLEADOR,1,PENDIENTE,CANCELADO", "ADMIN,3,PENDIENTE,CANCELADO",
        "EMPLEADOR,1,ACTIVO,FINALIZADO", "ADMIN,3,ACTIVO,FINALIZADO", "ADMIN,3,ACTIVO,CANCELADO"})
    void allowsAuthorizedTransition(String role, long id, String from, String to) {
        authenticate(role, id);
        contract.setStatus(from);
        when(contracts.findForUpdate(40L)).thenReturn(Optional.of(contract));
        saveContract();
        assertEquals(to, business.updateStatus("test@jobi.test", 40L, to).getStatus());
        assertEquals(to, contract.getStatus());
        verify(contracts).saveAndFlush(contract);
    }

    @ParameterizedTest
    @CsvSource({"EMPLEADOR,1,PENDIENTE,ACTIVO", "ADMIN,3,PENDIENTE,ACTIVO",
        "TRABAJADOR,2,ACTIVO,FINALIZADO", "TRABAJADOR,2,ACTIVO,CANCELADO", "EMPLEADOR,1,ACTIVO,CANCELADO"})
    void rejectsUnauthorizedTransition(String role, long id, String from, String to) {
        authenticate(role, id);
        contract.setStatus(from);
        when(contracts.findForUpdate(40L)).thenReturn(Optional.of(contract));
        assertStatus(HttpStatus.FORBIDDEN, () -> business.updateStatus("test@jobi.test", 40L, to));
        assertEquals(from, contract.getStatus());
        verify(contracts, never()).saveAndFlush(any(Contract.class));
    }

    @ParameterizedTest
    @CsvSource({"PENDIENTE,FINALIZADO", "PENDIENTE,PENDIENTE", "ACTIVO,ACTIVO", "FINALIZADO,ACTIVO", "CANCELADO,ACTIVO"})
    void rejectsInvalidTransition(String from, String to) {
        authenticate("ADMIN", 3L);
        contract.setStatus(from);
        when(contracts.findForUpdate(40L)).thenReturn(Optional.of(contract));
        assertStatus(HttpStatus.CONFLICT, () -> business.updateStatus("test@jobi.test", 40L, to));
        assertEquals(from, contract.getStatus());
        verify(contracts, never()).saveAndFlush(any(Contract.class));
    }

    @Test void rejectsMissingContractForUpdate() {
        authenticate("ADMIN", 3L);
        when(contracts.findForUpdate(40L)).thenReturn(Optional.empty());
        assertStatus(HttpStatus.NOT_FOUND, () -> business.updateStatus("test@jobi.test", 40L, "ACTIVO"));
    }

    @Test void rejectsOutsiderUpdate() {
        authenticate("TRABAJADOR", 99L);
        when(contracts.findForUpdate(40L)).thenReturn(Optional.of(contract));
        assertStatus(HttpStatus.NOT_FOUND, () -> business.updateStatus("test@jobi.test", 40L, "ACTIVO"));
    }
}
