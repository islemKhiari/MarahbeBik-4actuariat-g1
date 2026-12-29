package tn.esprit.ms1_hebergement.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import tn.esprit.ms1_hebergement.entity.TypeChambre;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Set;

@Schema(description = "Données pour créer ou modifier une chambre")
public record ChambreRequest(
        @Schema(description = "Nom de la chambre", example = "Chambre Jasmin")
        @NotBlank String nom,
        @Schema(description = "Type de chambre", example = "DOUBLE")
        @NotNull TypeChambre type,
        @Schema(description = "Nombre maximum de voyageurs", example = "2")
        @Min(1) int capacite,
        @Schema(description = "Début de la période d'ouverture (facultatif)", example = "2027-01-01")
        LocalDate dateDebut,
        @Schema(description = "Fin de la période d'ouverture (facultatif)", example = "2027-12-31")
        LocalDate dateFin,
        @Schema(description = "Prix par nuit en dinars", example = "150.00")
        @NotNull @DecimalMin("0.0") BigDecimal prixParNuit,
        @Schema(description = "Identifiants des équipements de la chambre", example = "[1, 2]")
        Set<Long> equipementIds
) {}
