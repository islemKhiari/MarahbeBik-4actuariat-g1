package tn.esprit.ms2_reservation.dto;

import io.swagger.v3.oas.annotations.media.Schema;

import java.time.LocalDate;

@Schema(description = "Période pendant laquelle une chambre est indisponible")
public record BlocResponse(
        @Schema(example = "1") Long identifiant,
        @Schema(description = "Identifiant de la chambre (MS1)", example = "1") Long identifiantChambre,
        @Schema(description = "Réservation à l'origine du bloc ; null pour un blocage manuel", example = "7",
                nullable = true) Long identifiantReservation,
        @Schema(example = "2027-02-01") LocalDate dateDebut,
        @Schema(description = "Jour où la chambre redevient libre (exclu)", example = "2027-02-05") LocalDate dateFin,
        @Schema(description = "RESERVATION pour une réservation, sinon le motif saisi par l'hôte",
                example = "RESERVATION") String motif
) {}
