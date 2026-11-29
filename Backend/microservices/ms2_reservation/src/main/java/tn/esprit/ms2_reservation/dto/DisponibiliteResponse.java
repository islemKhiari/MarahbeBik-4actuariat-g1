package tn.esprit.ms2_reservation.dto;

import io.swagger.v3.oas.annotations.media.Schema;

import java.time.LocalDate;

@Schema(description = "Résultat d'une vérification de disponibilité")
public record DisponibiliteResponse(
        @Schema(example = "1") Long identifiantChambre,
        @Schema(example = "2027-01-10") LocalDate dateArrivee,
        @Schema(example = "2027-01-13") LocalDate dateDepart,
        @Schema(description = "true si la chambre est libre sur toute la période", example = "true")
        boolean disponible
) {}