package tn.esprit.ms1_hebergement.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import java.time.LocalDate;
import java.util.List;

/** Prévisions météo de la ville d'une maison. */
@Schema(description = "Prévisions météo de la ville d'une maison")
public record MeteoResponse(
        @Schema(description = "Identifiant de la maison", example = "1")
        Long maisonId,
        @Schema(description = "Ville de la maison", example = "Sousse")
        String ville,
        @Schema(description = "Prévisions jour par jour")
        List<Prevision> previsions,
        @Schema(description = "Source des données", example = "Open-Meteo.com (CC BY 4.0)")
        String source
) {
    public record Prevision(
            @Schema(description = "Jour concerné", example = "2026-12-29")
            LocalDate date,
            @Schema(description = "État du ciel", example = "Peu nuageux")
            String description,
            @Schema(description = "Température minimale en °C", example = "11.5")
            Double temperatureMin,
            @Schema(description = "Température maximale en °C", example = "18.3")
            Double temperatureMax,
            @Schema(description = "Probabilité de pluie en %", example = "10")
            Integer probabilitePluie
    ) {}
}
