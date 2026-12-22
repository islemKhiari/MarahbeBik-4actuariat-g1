
package tn.esprit.ms2_reservation.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;
import java.util.List;

@Schema(description = "Demande de réservation. L'identité du voyageur est récupérée depuis Keycloak.")
public record ReservationRequest(

        @Schema(description = "Identifiant de la maison d'hôtes (MS1)", example = "1")
        @NotNull Long identifiantHebergement,

        @Schema(description = "Identifiant de la chambre (MS1)", example = "1")
        @NotNull Long identifiantChambre,

        @Schema(description = "Date d'arrivée", example = "2027-01-10")
        @NotNull LocalDate dateArrivee,

        @Schema(description = "Date de départ", example = "2027-01-13")
        @NotNull LocalDate dateDepart,

        @Schema(description = "Personnes qui séjournent")
        @NotEmpty List<@Valid InviteRequest> voyageurs,

        @Schema(description = "Politique d'annulation facultative", example = "1")
        Long politiqueAnnulationId

) {}
