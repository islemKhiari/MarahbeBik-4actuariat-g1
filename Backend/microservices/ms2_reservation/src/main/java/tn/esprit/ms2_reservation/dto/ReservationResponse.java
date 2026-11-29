package tn.esprit.ms2_reservation.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import tn.esprit.ms2_reservation.entity.StatutReservation;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

@Schema(description = "Réservation de séjour")
public record ReservationResponse(
        @Schema(example = "1") Long identifiant,
        @Schema(description = "Identifiant de la maison d'hôtes (MS1)", example = "1") Long identifiantHebergement,
        @Schema(description = "Identifiant de la chambre (MS1)", example = "1") Long identifiantChambre,
        @Schema(description = "Identifiant du voyageur (Keycloak)", example = "user-123") String identifiantVoyageur,
        @Schema(description = "Identifiant de l'hôte, récupéré depuis MS1", example = "host-456") String identifiantHote,
        @Schema(example = "2027-01-10") LocalDate dateArrivee,
        @Schema(example = "2027-01-13") LocalDate dateDepart,
        @Schema(description = "nuits x (prix par nuit + suppléments des équipements)", example = "345.00")
        BigDecimal prixTotal,
        StatutReservation statut,
        @Schema(description = "Renseignée uniquement si la réservation est annulée", nullable = true)
        Instant dateAnnulation,
        @Schema(description = "Pénalité figée au moment de l'annulation ; null tant que non annulée",
                example = "0.00", nullable = true)
        BigDecimal montantPenalite,
        @Schema(example = "1") Long politiqueAnnulationId,
        List<InviteResponse> voyageurs,
        List<HistoriqueStatutResponse> historique
) {}
