package com.jobi.dto.request;

import static org.junit.jupiter.api.Assertions.assertTrue;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Set;

import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;

import com.jobi.entity.EmploymentType;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import jakarta.validation.ValidatorFactory;

class FormValidationTest {

    private static ValidatorFactory factory;
    private static Validator validator;

    @BeforeAll
    static void setUp() {
        factory = Validation.buildDefaultValidatorFactory();
        validator = factory.getValidator();
    }

    @AfterAll
    static void tearDown() {
        factory.close();
    }

    private static void valid(Object request) {
        assertTrue(validator.validate(request).isEmpty(),
                () -> "Se esperaba un DTO válido: " + validator.validate(request));
    }

    private static <T> void invalid(T request, String field) {
        Set<ConstraintViolation<T>> violations = validator.validate(request);
        assertTrue(violations.stream().anyMatch(v ->
                v.getPropertyPath().toString().equals(field)),
                () -> "Se esperaba un error en " + field);
    }

    private UserRequest user() {
        return UserRequest.builder().firstName("María Elena")
                .lastName("Quispe-Sáenz").email("persona@example.com")
                .password("Password123").phone("987654321")
                .accountType("TRABAJADOR").build();
    }

    private EmployerProfileRequest employer() {
        return EmployerProfileRequest.builder().employerType("EMPRESA")
                .ruc("20123456789").companyName("Empresa JOBI").build();
    }

    private WorkerProfileRequest worker() {
        return WorkerProfileRequest.builder().occupation("Desarrollador Java")
                .description("Experiencia laboral").build();
    }

    private JobOfferRequest offer() {
        return JobOfferRequest.builder().employerId(1L).title("Analista")
                .description("Desarrollo de software").category("Tecnología")
                .location("Abancay").modality("PRESENCIAL")
                .employmentType(EmploymentType.FORMAL).build();
    }

    private JobOfferUpdateRequest update() {
        return JobOfferUpdateRequest.builder().title("Analista")
                .description("Desarrollo de software").category("Tecnología")
                .location("Abancay").modality("PRESENCIAL").build();
    }

    private ContractRequest contract() {
        return ContractRequest.builder().applicationId(1L)
                .startDate(LocalDate.now()).salary(new BigDecimal("1500.00"))
                .build();
    }

    @ParameterizedTest
    @ValueSource(strings = {"José", "María Elena", "Ñahui", "Ana-María",
            "O'Connor", "D’Angelo", "Jose\u0301"})
    void acceptsValidNames(String name) {
        UserRequest request = user();
        request.setFirstName(name);
        request.setLastName(name);
        valid(request);
    }

    @ParameterizedTest
    @NullAndEmptySource
    @ValueSource(strings = {" Carlos", "Carlos ", "Carlos1", "J@ne",
            "Ana  María", "-Ana", "Ana-", "\u00a0", "   "})
    void rejectsInvalidNames(String name) {
        UserRequest request = user();
        request.setFirstName(name);
        request.setLastName(name);
        invalid(request, "firstName");
        invalid(request, "lastName");
    }

    @ParameterizedTest
    @NullAndEmptySource
    @ValueSource(strings = {"1234567", "987654321", "+51 987654321",
            "(083) 123456", "987-654-321", "111111111111111"})
    void acceptsOptionalOrValidPhone(String phone) {
        UserRequest request = user();
        request.setPhone(phone);
        valid(request);
    }

    @ParameterizedTest
    @ValueSource(strings = {"123456", "1111111111111111", "ABC1234",
            "+++++++", " 987654321", "987654321 ", "987--654-321",
            "(083 123456", "   "})
    void rejectsInvalidPhone(String phone) {
        UserRequest request = user();
        request.setPhone(phone);
        invalid(request, "phone");
    }

    @ParameterizedTest
    @NullAndEmptySource
    @ValueSource(strings = {"incorrecto", " persona@example.com",
            "persona@example.com ", "   "})
    void rejectsInvalidEmail(String email) {
        UserRequest request = user();
        request.setEmail(email);
        invalid(request, "email");
        invalid(new LoginRequest(email, "Password123"), "email");
    }

    @Test
    void rejectsOutOfBoundsAccountFields() {
        UserRequest request = user();
        request.setFirstName("a".repeat(101));
        request.setLastName("a".repeat(101));
        request.setEmail("a".repeat(64) + "@" + "b".repeat(63)
                + "." + "c".repeat(20) + ".com");
        invalid(request, "firstName");
        invalid(request, "lastName");
        invalid(request, "email");
        invalid(new LoginRequest(request.getEmail(), "Password123"), "email");
    }

    @ParameterizedTest
    @ValueSource(strings = {"Password123", " Password123 ", "Contraseña válida"})
    void preservesLiteralPassword(String password) {
        UserRequest request = user();
        request.setPassword(password);
        valid(request);
        valid(new LoginRequest(request.getEmail(), password));
    }

    @ParameterizedTest
    @NullAndEmptySource
    @ValueSource(strings = {"        ", "\u00a0\u00a0", "\t\n"})
    void rejectsBlankPasswords(String password) {
        UserRequest request = user();
        request.setPassword(password);
        invalid(request, "password");
        invalid(new LoginRequest(request.getEmail(), password), "password");
    }

    @Test
    void validatesPasswordLengthInUtf8WithoutChangingLegacyLogin() {
        UserRequest request = user();
        for (String password : new String[] {"a".repeat(72), "ñ".repeat(36)}) {
            request.setPassword(password);
            valid(request);
            valid(new LoginRequest(request.getEmail(), password));
        }
        for (String password : new String[] {"a".repeat(73), "ñ".repeat(37)}) {
            request.setPassword(password);
            invalid(request, "password");
            invalid(new LoginRequest(request.getEmail(), password), "password");
        }
        request.setPassword("12345");
        invalid(request, "password");
        valid(new LoginRequest(request.getEmail(), "12345"));
    }

    @ParameterizedTest
    @NullAndEmptySource
    @ValueSource(strings = {"20123456789", "00123456789"})
    void acceptsOptionalOrElevenDigitRuc(String ruc) {
        EmployerProfileRequest request = employer();
        request.setRuc(ruc);
        valid(request);
    }

    @ParameterizedTest
    @ValueSource(strings = {"2012345678", "201234567890", "2012345678A",
            " 20123456789", "20123456789 ", "20-123456789", "           "})
    void rejectsInvalidRuc(String ruc) {
        EmployerProfileRequest request = employer();
        request.setRuc(ruc);
        invalid(request, "ruc");
    }

    @Test
    void validatesEmployerProfileText() {
        EmployerProfileRequest request = employer();
        request.setCompanyName(" Empresa");
        request.setEmployerType("123");
        request.setDescription("a".repeat(2001));
        request.setAddress("Av. Principal ");
        request.setLocation(" Abancay");
        request.setUserId(0L);
        for (String field : new String[] {"companyName", "employerType",
                "description", "address", "location", "userId"}) {
            invalid(request, field);
        }
    }

    @Test
    void validatesWorkerProfileText() {
        WorkerProfileRequest request = worker();
        valid(request);
        request.setOccupation("123");
        request.setDescription(" Texto");
        request.setSkills("Java ");
        request.setExperience("a".repeat(2001));
        request.setPracticalExperience("   ");
        request.setLocation("Abancay\n");
        request.setAvailability("\u00a0Mañanas");
        for (String field : new String[] {"occupation", "description", "skills",
                "experience", "practicalExperience", "location", "availability"}) {
            invalid(request, field);
        }
    }

    @Test
    void rejectsInvalidNewAndEditedJobOfferText() {
        for (BaseJobOfferRequest request : new BaseJobOfferRequest[] {offer(), update()}) {
            valid(request);
            request.setTitle("   ");
            request.setDescription("a".repeat(5001));
            request.setCategory("123");
            request.setLocation(" Abancay");
            for (String field : new String[] {"title", "description", "category", "location"}) {
                invalid(request, field);
            }
        }
        JobOfferRequest request = offer();
        request.setModality("a".repeat(31));
        request.setAvailability("Texto ");
        request.setSalaryType("a".repeat(31));
        invalid(request, "modality");
        invalid(request, "availability");
        invalid(request, "salaryType");
        JobOfferUpdateRequest edit = update();
        edit.setModality("123");
        edit.setAvailability(" Texto");
        edit.setSalaryType("MENSUAL ");
        invalid(edit, "modality");
        invalid(edit, "availability");
        invalid(edit, "salaryType");
    }

    @ParameterizedTest
    @ValueSource(strings = {"0.01", "100", "1500.50", "99999999.99"})
    void acceptsValidSalaries(String salary) {
        BigDecimal amount = new BigDecimal(salary);
        JobOfferRequest request = offer();
        request.setSalary(amount);
        valid(request);
        JobOfferUpdateRequest edit = update();
        edit.setSalary(amount);
        valid(edit);
        ContractRequest contract = contract();
        contract.setSalary(amount);
        valid(contract);
    }

    @ParameterizedTest
    @ValueSource(strings = {"-1", "0", "1.001", "100000000", "999999999.99"})
    void rejectsInvalidSalaries(String salary) {
        BigDecimal amount = new BigDecimal(salary);
        JobOfferRequest request = offer();
        request.setSalary(amount);
        invalid(request, "salary");
        JobOfferUpdateRequest edit = update();
        edit.setSalary(amount);
        invalid(edit, "salary");
        ContractRequest contract = contract();
        contract.setSalary(amount);
        invalid(contract, "salary");
    }

    @Test
    void acceptsEmptyOptionalFieldsAndMultilineText() {
        EmployerProfileRequest employer = employer();
        employer.setDescription("");
        valid(employer);
        WorkerProfileRequest worker = worker();
        worker.setDescription("Línea 1\nLínea 2");
        worker.setExperience("");
        valid(worker);
        ApplicationRequest application = ApplicationRequest.builder().jobOfferId(1L)
                .message("").experience("Primera línea\nSegunda línea").build();
        valid(application);
        ContractRequest contract = contract();
        contract.setConditions("");
        valid(contract);
        valid(offer());
        valid(update());
    }

    @Test
    void validatesApplicationFields() {
        ApplicationRequest request = ApplicationRequest.builder()
                .jobOfferId(0L).message(" Hola").skills("Java ")
                .experience("a".repeat(2001)).availability("  ").build();
        for (String field : new String[] {"jobOfferId", "message", "skills",
                "experience", "availability"}) {
            invalid(request, field);
        }
    }

    @Test
    void validatesContractFields() {
        ContractRequest request = contract();
        request.setApplicationId(-1L);
        request.setStartDate(null);
        request.setSalary(null);
        request.setConditions(" Condiciones ");
        for (String field : new String[] {"applicationId", "startDate", "salary", "conditions"}) {
            invalid(request, field);
        }
        request.setConditions("a".repeat(5001));
        invalid(request, "conditions");
    }
}
