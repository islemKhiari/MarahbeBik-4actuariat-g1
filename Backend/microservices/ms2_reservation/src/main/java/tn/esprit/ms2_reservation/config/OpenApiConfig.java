package tn.esprit.ms2_reservation.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import io.swagger.v3.oas.models.media.Content;
import io.swagger.v3.oas.models.media.MediaType;
import io.swagger.v3.oas.models.servers.Server;
import org.springdoc.core.customizers.OpenApiCustomizer;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import java.util.List;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI reservationOpenApi(
            @Value("${server.port:8095}") String port) {

        return new OpenAPI()
                .info(new Info()
                        .title("Réservation Microservice API")
                        .version("1.0.0")
                        .description("REST API pour gérer les réservations de séjour.")
                        .contact(new Contact().name("Equipe MarahbeBik")))
                .servers(List.of(
                        new Server()
                                .url("http://localhost:8089")
                                .description("API Gateway"),
                        new Server()
                                .url("http://localhost:" + port)
                                .description("Local")
                ))
                .addSecurityItem(new SecurityRequirement().addList("bearerAuth"))
                .components(new Components()
                        .addSecuritySchemes(
                                "bearerAuth",
                                new SecurityScheme()
                                        .name("bearerAuth")
                                        .type(SecurityScheme.Type.HTTP)
                                        .scheme("bearer")
                                        .bearerFormat("JWT")));
    }
    @Bean
    public OpenApiCustomizer erreurCustomizer() {
        return openApi -> {
            Content contenuErreur = new Content()
                    .addMediaType("application/json", new MediaType());

            if (openApi.getPaths() == null) {
                return;
            }

            openApi.getPaths().values().forEach(chemin ->
                    chemin.readOperations().forEach(operation -> {
                        if (operation.getResponses() == null) {
                            return;
                        }

                        operation.getResponses().forEach((code, reponse) -> {
                            boolean erreur = code.startsWith("4") || code.startsWith("5");

                            if (erreur && reponse.getContent() == null) {
                                reponse.setContent(contenuErreur);
                            }
                        });
                    }));
        };
    }
}