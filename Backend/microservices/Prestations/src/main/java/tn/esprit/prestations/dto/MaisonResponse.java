package tn.esprit.prestations.dto;

import java.util.List;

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