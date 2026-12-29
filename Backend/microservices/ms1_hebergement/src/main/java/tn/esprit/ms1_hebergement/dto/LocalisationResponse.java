package tn.esprit.ms1_hebergement.dto;

import io.swagger.v3.oas.annotations.media.Schema;

/** Position approximative d'une maison : le centre de sa ville, pas l'adresse exacte. */
@Schema(description = "Position approximative d'une maison (centre de sa ville)")
public record LocalisationResponse(
        @Schema(description = "Identifiant de la maison", example = "1")
        Long maisonId,
        @Schema(description = "Ville de la maison", example = "Sousse")
        String ville,
        @Schema(description = "Latitude de la ville", example = "35.82539")
        double latitude,
        @Schema(description = "Longitude de la ville", example = "10.63699")
        double longitude
) {}
