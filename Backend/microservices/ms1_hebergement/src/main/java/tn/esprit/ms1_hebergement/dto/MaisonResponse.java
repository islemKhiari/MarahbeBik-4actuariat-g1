package tn.esprit.ms1_hebergement.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import java.util.List;

@Schema(description = "Maison d'hôtes avec ses chambres")
public record MaisonResponse(
        @Schema(description = "Identifiant de la maison", example = "1")
        Long id,
        @Schema(description = "Nom de la maison", example = "Dar El Yasmine")
        String nom,
        @Schema(description = "Description de la maison", example = "Maison d'hôtes traditionnelle proche de la médina")
        String description,
        @Schema(description = "Ville de la maison", example = "Sousse")
        String ville,
        @Schema(description = "Adresse de la maison", example = "12 rue de la Médina")
        String adresse,
        @Schema(description = "Adresses des photos, la première est la principale", example = "[\"https://exemple.tn/photo1.jpg\"]")
        List<String> photos,
        @Schema(description = "Nom d'utilisateur Keycloak du propriétaire", example = "prop-001")
        String proprietaireId,
        @Schema(description = "Chambres de la maison")
        List<ChambreResponse> chambres
) {}
