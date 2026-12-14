package com.jobi.config;

import java.util.Set;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springdoc.core.customizers.OpenApiCustomizer;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.Operation;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.media.Content;
import io.swagger.v3.oas.models.media.IntegerSchema;
import io.swagger.v3.oas.models.media.MediaType;
import io.swagger.v3.oas.models.media.ObjectSchema;
import io.swagger.v3.oas.models.media.Schema;
import io.swagger.v3.oas.models.media.StringSchema;
import io.swagger.v3.oas.models.responses.ApiResponse;
import io.swagger.v3.oas.models.security.SecurityScheme;

@Configuration
public class OpenApiConfig {

    private static final String ERROR_SCHEMA_REF =
            "#/components/schemas/ApiErrorResponse";

    private static final Set<String> CREATED_OPERATIONS = Set.of(
            "register",
            "registerUser",
            "createMyWorkerProfile",
            "createEmployerProfile",
            "createJobOffer",
            "createApplication",
            "createApplicationWithCv",
            "createContract");

    @Bean
    OpenAPI jobiOpenApi() {
        return new OpenAPI()
                .info(new Info()
                        .title("JOBI API")
                        .version("1.0.0")
                        .description("API REST de la plataforma JOBI."))
                .components(new Components()
                        .addSecuritySchemes(
                                "bearerAuth",
                                new SecurityScheme()
                                        .type(SecurityScheme.Type.HTTP)
                                        .scheme("bearer")
                                        .bearerFormat("JWT")));
    }

    @Bean
    OpenApiCustomizer documentCommonResponses() {
        return openApi -> {

            openApi.getComponents().addSchemas(
                    "ApiErrorResponse",
                    errorResponseSchema());

            openApi.getPaths().forEach((path, pathItem) ->
                    pathItem.readOperationsMap().forEach(
                            (ignored, operation) -> {

                                addCommonResponses(path, operation);

                                normalizeSuccessResponseContent(operation);

                            }));
        };
    }

    private void normalizeSuccessResponseContent(
            Operation operation) {

        if (operation.getResponses() == null) {
            return;
        }

        operation.getResponses().forEach((statusCode, response) -> {

            if (!statusCode.matches("2\\d\\d")) {
                return;
            }

            Content content = response.getContent();

            if (content == null || !content.containsKey("*/*")) {
                return;
            }

            MediaType mediaType = content.remove("*/*");

            String targetContentType =
                    "downloadApplicationCv".equals(
                            operation.getOperationId())
                            ? "application/pdf"
                            : "application/json";

            content.putIfAbsent(targetContentType, mediaType);

        });
    }

    private void addCommonResponses(
            String path,
            Operation operation) {

        if (CREATED_OPERATIONS.contains(operation.getOperationId())) {

            ApiResponse response = operation.getResponses().get("201");

            if (response == null) {

                response = new ApiResponse()
                        .description("El recurso se creó correctamente.");

                ApiResponse defaultResponse =
                        operation.getResponses().remove("200");

                if (defaultResponse != null) {
                    response.content(defaultResponse.getContent());
                }

                operation.getResponses().addApiResponse("201", response);
            }

            operation.getResponses().remove("200");
        }

        boolean hasParameters = operation.getParameters() != null
                && !operation.getParameters().isEmpty();

        boolean hasRequestBody = operation.getRequestBody() != null;

        if (hasParameters || hasRequestBody) {

            operation.getResponses().putIfAbsent(
                    "400",
                    errorResponse(
                            "Los parámetros o datos enviados no son válidos.",
                            true));
        }

        boolean secured = operation.getSecurity() != null
                && !operation.getSecurity().isEmpty();

        if (secured) {

            operation.getResponses().putIfAbsent(
                    "401",
                    errorResponse(
                            "Se requiere un token JWT válido.",
                            false));

            if (!"getCurrentUser".equals(operation.getOperationId())) {

                operation.getResponses().putIfAbsent(
                        "403",
                        errorResponse(
                                "El rol autenticado no tiene permiso para esta operación.",
                                false));
            }
        }

        if ("register".equals(operation.getOperationId())
                || "registerUser".equals(operation.getOperationId())) {

            operation.getResponses().putIfAbsent(
                    "409",
                    errorResponse(
                            "La operación entra en conflicto con una regla de negocio.",
                            true));
        }

        if (hasMultipartBody(operation)) {

            operation.getResponses().putIfAbsent(
                    "413",
                    errorResponse(
                            "El tamaño del archivo supera el límite permitido.",
                            false));

            operation.getResponses().putIfAbsent(
                    "415",
                    errorResponse(
                            "El tipo de contenido enviado no es compatible.",
                            false));
        }

        if (hasResourceIdentifier(path)) {

            operation.getResponses().putIfAbsent(
                    "404",
                    errorResponse(
                            "No se encontró el recurso solicitado.",
                            false));
        }
    }

    private boolean hasResourceIdentifier(String path) {

        return path.contains("{id}")
                || path.contains("{userId}")
                || path.contains("{workerId}")
                || path.contains("{jobOfferId}")
                || path.contains("{applicationId}")
                || path.contains("{employerId}");
    }

    private boolean hasMultipartBody(Operation operation) {

        return operation.getRequestBody() != null
                && operation.getRequestBody().getContent() != null
                && operation.getRequestBody().getContent()
                        .containsKey("multipart/form-data");
    }

    private ApiResponse errorResponse(
            String description,
            boolean hasBody) {

        ApiResponse response = new ApiResponse()
                .description(description);

        if (hasBody) {

            response.content(new Content().addMediaType(
                    "application/json",
                    new MediaType().schema(
                            new Schema<>().$ref(ERROR_SCHEMA_REF))));
        }

        return response;
    }

    private Schema<?> errorResponseSchema() {

        return new ObjectSchema()
                .addProperty(
                        "timestamp",
                        new StringSchema().format("date-time"))
                .addProperty("status", new IntegerSchema())
                .addProperty("error", new StringSchema())
                .addProperty("message", new StringSchema());
    }
}