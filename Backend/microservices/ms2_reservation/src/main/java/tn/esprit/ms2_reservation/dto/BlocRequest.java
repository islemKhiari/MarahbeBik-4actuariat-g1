package tn.esprit.ms2_reservation.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;

// Blocage manuel d'une chambre par l'hôte (dateFin = jour où la chambre redevient libre)
@Schema(description = "Blocage manuel d'une chambre par l'hôte")
public record BlocRequest(
        @Schema(description = "Identifiant de la chambre (MS1)", example = "1")
        @NotNull Long identifiantChambre,
        @Schema(description = "Premier jour bloqué", example = "2027-02-01")
        @NotNull LocalDate dateDebut,
        @Schema(description = "Jour où la chambre redevient libre (exclu)", example = "2027-02-05")
        @NotNull LocalDate dateFin,
        @Schema(description = "Raison du blocage", example = "Travaux de peinture")
        @NotBlank String motif
) {}

