package tn.esprit.prestations.dto;

import java.util.List;

@com.fasterxml.jackson.annotation.JsonIgnoreProperties(ignoreUnknown = true)
public record MaisonResponse(
        Long id,
        String nom,
        String description,
        String ville,
        String adresse,
        List<String> photos,
        String proprietaireId
) {
}
