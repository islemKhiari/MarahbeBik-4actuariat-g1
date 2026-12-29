package tn.esprit.ms1_hebergement.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import tn.esprit.ms1_hebergement.entity.TypeChambre;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Schema(description = "Chambre d'une maison d'hôtes")
public record ChambreResponse(
        @Schema(description = "Identifiant de la chambre", example = "1")
        Long id,
        @Schema(description = "Identifiant de la maison", example = "1")
        Long maisonId,
        @Schema(description = "Nom de la chambre", example = "Chambre Jasmin")
        String nom,
        @Schema(description = "Type de chambre", example = "DOUBLE")
        TypeChambre type,
        @Schema(description = "Nombre maximum de voyageurs", example = "2")
        int capacite,
        @Schema(description = "Début de la période d'ouverture (facultatif)", example = "2027-01-01")
        LocalDate dateDebut,
        @Schema(description = "Fin de la période d'ouverture (facultatif)", example = "2027-12-31")
        LocalDate dateFin,
        @Schema(description = "Prix par nuit en dinars", example = "150.00")
        BigDecimal prixParNuit,
        @Schema(description = "Équipements de la chambre")
        List<EquipementResponse> equipements
) {}
