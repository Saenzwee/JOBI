package com.jobi;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.HashSet;
import java.util.Iterator;
import java.util.Map;
import java.util.Set;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.transaction.annotation.Transactional;

import com.jobi.repository.ApplicationRepository;
import com.jobi.repository.ContractRepository;
import com.jobi.repository.JobOfferRepository;

@SpringBootTest
@AutoConfigureMockMvc
class JobiBackendApplicationTests {

	@Autowired
	private MockMvc mockMvc;

	private final ObjectMapper objectMapper = new ObjectMapper();

	@Autowired
	private ApplicationRepository applicationRepository;

	@Autowired
	private ContractRepository contractRepository;

	@Autowired
	private JobOfferRepository jobOfferRepository;

	@Test
	void contextLoads() {
	}

	@Test
	@Transactional
	void repositoriesUseDataAccessLockFragments() {
		assertTrue(jobOfferRepository.findForUpdate(Long.MAX_VALUE).isEmpty());
		assertTrue(applicationRepository.findForUpdate(Long.MAX_VALUE).isEmpty());
		assertTrue(contractRepository.findForUpdate(Long.MAX_VALUE).isEmpty());
	}

	@Test
	void rejectsMalformedSearchParameters() throws Exception {
		mockMvc.perform(get("/api/job-offers/search")
				.param("employmentType", "UNKNOWN"))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.error")
						.value("Solicitud incorrecta"));

		mockMvc.perform(get("/api/job-offers/search")
				.param("minSalary", "-1"))
				.andExpect(status().isBadRequest());
	}

	@Test
	void publishesOpenApiContractForCurrentEndpoints() throws Exception {
		String response = mockMvc.perform(get("/v3/api-docs"))
				.andExpect(status().isOk())
				.andReturn()
				.getResponse()
				.getContentAsString();
		JsonNode document = objectMapper.readTree(response);

		assertEquals(
				"bearer",
				document.path("components")
						.path("securitySchemes")
						.path("bearerAuth")
						.path("scheme")
						.asText());
		assertEquals(
				"searchActiveJobOffers",
				document.path("paths")
						.path("/api/job-offers/search")
						.path("get")
						.path("operationId")
						.asText());
		assertTrue(document.path("paths")
				.path("/api/users")
				.path("get")
				.path("security")
				.isArray());
		assertFalse(document.path("paths")
				.path("/api/auth/login")
				.path("post")
				.has("security"));
		assertTrue(document.path("paths")
				.path("/api/auth/register")
				.path("post")
				.path("responses")
				.has("201"));
		assertTrue(document.path("paths")
				.path("/api/job-offers")
				.path("post")
				.path("responses")
				.has("201"));
		assertEquals(
				"binary",
				document.path("paths")
						.path("/api/applications/{id}/cv")
						.path("get")
						.path("responses")
						.path("200")
						.path("content")
						.path("application/pdf")
						.path("schema")
						.path("format")
						.asText());

		JsonNode applicationCreate = document.path("paths")
				.path("/api/applications")
				.path("post")
				.path("requestBody")
				.path("content");
		assertTrue(applicationCreate.has("application/json"));
		assertTrue(applicationCreate.has("multipart/form-data"));
		assertTrue(applicationCreate.path("multipart/form-data")
				.path("schema")
				.path("properties")
				.has("request"));
		assertTrue(applicationCreate.path("multipart/form-data")
				.path("schema")
				.path("properties")
				.has("cv"));
		assertTrue(document.path("paths")
				.path("/api/users")
				.path("get")
				.path("responses")
				.path("401")
				.isObject());
		JsonNode searchParameters = document.path("paths")
				.path("/api/job-offers/search")
				.path("get")
				.path("parameters");
		assertTrue(hasParameter(searchParameters, "keyword"));
		assertTrue(hasParameter(searchParameters, "maxSalary"));

		Set<String> operationIds = new HashSet<>();
		int operationCount = 0;
		Iterator<JsonNode> paths = document.path("paths").elements();
		while (paths.hasNext()) {
			Iterator<Map.Entry<String, JsonNode>> pathFields =
					paths.next().fields();
			while (pathFields.hasNext()) {
				JsonNode operation = pathFields.next().getValue();
				if (operation.has("operationId")) {
					operationCount++;
					assertTrue(operationIds.add(
							operation.path("operationId").asText()));
				}
			}
		}
		assertEquals(43, operationCount);
		assertTrue(document.path("components")
				.path("schemas")
				.has("ApiErrorResponse"));
	}

	private boolean hasParameter(JsonNode parameters, String name) {
		for (JsonNode parameter : parameters) {
			if (name.equals(parameter.path("name").asText())) {
				return true;
			}
		}
		return false;
	}

}
