package tn.esprit.ms1_hebergement.dto;

import java.time.LocalDate;
import java.util.List;

/** Prévisions météo de la ville d'une maison. */
public record MeteoResponse(
        Long maisonId,
        String ville,
        List<Prevision> previsions,
        String source
) {
    public record Prevision(
            LocalDate date,
            String description,
            Double temperatureMin,
            Double temperatureMax,
            Integer probabilitePluie
    ) {}
}
