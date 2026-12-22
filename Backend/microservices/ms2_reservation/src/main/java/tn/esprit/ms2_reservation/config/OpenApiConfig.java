package tn.esprit.ms2_reservation.config;

import io.swagger.v3.core.converter.ModelConverters;
import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.media.Content;
import io.swagger.v3.oas.models.media.MediaType;
import io.swagger.v3.oas.models.media.Schema;
import io.swagger.v3.oas.models.servers.Server;
import org.springdoc.core.customizers.OpenApiCustomizer;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import tn.esprit.ms2_reservation.exception.GestionnaireExceptions;

import java.util.List;
import java.util.Map;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI reservationOpenApi(
            @Value("${server.port:8084}") String port) {

        return new OpenAPI()
                .info(new Info()
                        .title("Réservation Microservice API")
                        .version("1.0.0")
                        .description(
                                "REST API pour gérer les réservations de séjour, les invités, "
                                        + "les blocs de disponibilité des chambres et les politiques d'annulation."))
                .servers(List.of(
                        new Server()
                                .url("http://localhost:8089")
                                .description("API Gateway"),
                        new Server()
                                .url("http://localhost:" + port)
                                .description("Local")));
    }
    @Bean
    public OpenApiCustomizer erreurCustomizer() {
        return openApi -> {
            Components components = openApi.getComponents() != null ? openApi.getComponents() : new Components();
            openApi.setComponents(components);

            Map<String, Schema> schemas = ModelConverters.getInstance().readAll(GestionnaireExceptions.Erreur.class);
            schemas.forEach(components::addSchemas);

            Content contenuErreur = new Content().addMediaType("application/json",
                    new MediaType().schema(new Schema<>().$ref("#/components/schemas/Erreur")));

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