package tn.esprit.ms1_hebergement.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;

import java.util.List;

@Schema(description = "Données pour créer ou modifier une maison")
public record MaisonRequest(
        @Schema(description = "Nom de la maison", example = "Dar El Yasmine")
        @NotBlank String nom,
        @Schema(description = "Description de la maison", example = "Maison d'hôtes traditionnelle proche de la médina")
        String description,
        @Schema(description = "Ville de la maison", example = "Sousse")
        @NotBlank String ville,
        @Schema(description = "Adresse de la maison", example = "12 rue de la Médina")
        @NotBlank String adresse,
        @Schema(description = "Adresses des photos, la première est la principale", example = "[\"https://exemple.tn/photo1.jpg\"]")
        List<String> photos,
        @Schema(description = "Nom d'utilisateur Keycloak du propriétaire", example = "prop-001")
        @NotBlank String proprietaireId
) {}
