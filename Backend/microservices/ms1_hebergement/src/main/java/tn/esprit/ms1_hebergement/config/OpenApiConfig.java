package tn.esprit.ms1_hebergement.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.Operation;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.media.Content;
import io.swagger.v3.oas.models.media.MediaType;
import io.swagger.v3.oas.models.media.Schema;
import io.swagger.v3.oas.models.responses.ApiResponse;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import io.swagger.v3.oas.models.servers.Server;
import org.springdoc.core.customizers.OpenApiCustomizer;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.util.List;
import java.util.Set;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI hebergementOpenApi(@Value("${server.port:8082}") String port) {
        return new OpenAPI()
                .info(new Info()
                        .title("Hébergement Microservice API")
                        .version("1.0.0")
                        .description("REST API pour gérer les maisons d'hôtes, leurs chambres (avec prix par nuit) et les équipements proposés.")
                        .contact(new Contact().name("Equipe MarahbeBik")))
                .servers(List.of(
                        new Server().url("http://localhost:8089").description("API Gateway"),
                        new Server().url("http://localhost:" + port).description("Local")))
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

    /**
     * Complète la documentation de tous les endpoints en un seul endroit :
     * - ajoute 401 (pas de token) et 403 (mauvais rôle) ;
     * - affiche le format JSON "Erreur" pour les autres réponses 4xx et 5xx.
     */
    @Bean
    public OpenApiCustomizer documenterLesErreurs() {
        return openApi -> {
            openApi.getComponents().addSchemas("Erreur", schemaErreur());
            openApi.getPaths().values().stream()
                    .flatMap(chemin -> chemin.readOperations().stream())
                    .map(Operation::getResponses)
                    .forEach(reponses -> {
                        reponses.putIfAbsent("401", new ApiResponse()
                                .description("Token absent, invalide ou expiré"));
                        reponses.putIfAbsent("403", new ApiResponse()
                                .description("Accès refusé : rôle insuffisant"));
                        reponses.forEach((code, reponse) -> {
                            if (code.equals("401") || code.equals("403")) {
                                reponse.setContent(null); // Spring Security répond sans corps
                            } else if (code.startsWith("4") || code.startsWith("5")) {
                                reponse.setContent(contenuErreur());
                            }
                        });
                    });
        };
    }

    private Content contenuErreur() {
        return new Content().addMediaType("application/json", new MediaType()
                .schema(new Schema<>().$ref("#/components/schemas/Erreur")));
    }

    private Schema<?> schemaErreur() {
        return champ("object", null)
                .description("Format des erreurs de MS1")
                .addProperty("statut", champ("integer", 404))
                .addProperty("message", champ("string", "Maison introuvable : 99"))
                .addProperty("date", champ("string", "2026-12-29T10:15:30"));
    }

    private Schema<?> champ(String type, Object exemple) {
        Schema<?> schema = new Schema<>();
        schema.setType(type);            // OpenAPI 3.0
        schema.setTypes(Set.of(type));   // OpenAPI 3.1
        if (exemple != null) {
            schema.setExample(exemple);
        }
        return schema;
    }
}
