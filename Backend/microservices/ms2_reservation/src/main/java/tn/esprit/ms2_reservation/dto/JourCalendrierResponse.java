package tn.esprit.ms2_reservation.dto;

import io.swagger.v3.oas.annotations.media.Schema;

import java.time.LocalDate;

@Schema(description = "État d'une chambre pour une journée donnée")
public record JourCalendrierResponse(
        @Schema(example = "2027-01-10") LocalDate date,
        @Schema(description = "LIBRE, RESERVE (reservation) ou BLOQUE (blocage manuel)",
                example = "RESERVE") String statut,
        @Schema(description = "Reservation a l'origine de l'occupation ; null si LIBRE ou BLOQUE",
                example = "7", nullable = true) Long identifiantReservation,
        @Schema(description = "Motif du bloc (RESERVATION ou motif saisi par l'hote)",
                example = "RESERVATION", nullable = true) String motif
) {}
