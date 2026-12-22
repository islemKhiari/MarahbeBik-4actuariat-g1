package tn.esprit.prestations.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.servers.Server;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.List;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI prestationOpenApi(
            @Value("${server.port:8083}") String port) {

        return new OpenAPI()

                .info(new Info()
                        .title("Prestations Microservice API")
                        .version("1.0.0")
                        .description(
                                "REST API to manage prestations "
                                        + "and their reservations "
                                        + "(bidirectional one-to-many relationship).")
                        .contact(new Contact()
                                .name("Equipe MarahbeBik")))

                .servers(List.of(
                        new Server()
                                .url("http://localhost:8089")
                                .description("API Gateway"),
                        new Server()
                                .url("http://localhost:" + port)
                                .description("Local")))

                .addSecurityItem(
                        new SecurityRequirement()
                                .addList("bearerAuth"))

                .components(new Components()
                        .addSecuritySchemes(
                                "bearerAuth",
                                new SecurityScheme()
                                        .name("bearerAuth")
                                        .type(SecurityScheme.Type.HTTP)
                                        .scheme("bearer")
                                        .bearerFormat("JWT")));
    }
}