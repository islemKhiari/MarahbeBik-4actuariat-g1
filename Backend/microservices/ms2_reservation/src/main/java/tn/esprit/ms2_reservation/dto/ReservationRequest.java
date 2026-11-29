package tn.esprit.ms2_reservation.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;
import java.util.List;

// L'hôte et le prix total ne sont pas envoyés : MS2 les calcule à partir de MS1
@Schema(description = "Demande de réservation. L'hôte et le prix total sont calculés par MS2 à partir de MS1.")
public record ReservationRequest(
        @Schema(description = "Identifiant de la maison d'hôtes (MS1)", example = "1")
        @NotNull Long identifiantHebergement,
        @Schema(description = "Identifiant de la chambre (MS1), qui doit appartenir à cette maison", example = "1")
        @NotNull Long identifiantChambre,
        @Schema(description = "Identifiant du voyageur (Keycloak)", example = "user-123")
        @NotBlank String identifiantVoyageur,
        @Schema(description = "Ne peut pas être dans le passé", example = "2027-01-10")
        @NotNull LocalDate dateArrivee,
        @Schema(description = "Doit être postérieure à la date d'arrivée", example = "2027-01-13")
        @NotNull LocalDate dateDepart,
        @Schema(description = "Personnes qui séjournent (au plus la capacité de la chambre)")
        @NotEmpty List<@Valid InviteRequest> voyageurs,
        @Schema(description = "Facultatif : sinon la première politique active est utilisée",
                example = "1", nullable = true)
        Long politiqueAnnulationId
) {}
