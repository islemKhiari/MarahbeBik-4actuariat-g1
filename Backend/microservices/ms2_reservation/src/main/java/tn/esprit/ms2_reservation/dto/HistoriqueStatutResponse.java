package tn.esprit.ms2_reservation.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import tn.esprit.ms2_reservation.entity.StatutReservation;

import java.time.Instant;

@Schema(description = "Ligne de l'historique des statuts d'une réservation")
public record HistoriqueStatutResponse(
        @Schema(example = "1") Long identifiant,
        @Schema(description = "Statut précédent ; null à la création de la réservation", nullable = true)
        StatutReservation ancienStatut,
        StatutReservation nouveauStatut,
        @Schema(example = "2027-01-02T10:15:30Z") Instant modifieLe,
        @Schema(description = "Identifiant de l'utilisateur (Keycloak)", example = "user-123") String modifiePar,
        @Schema(example = "Création de la réservation") String motif
) {}