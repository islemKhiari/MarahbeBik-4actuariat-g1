package tn.esprit.ms1_hebergement.dto;

/** Position approximative d'une maison : le centre de sa ville, pas l'adresse exacte. */
public record LocalisationResponse(
        Long maisonId,
        String ville,
        double latitude,
        double longitude
) {}
