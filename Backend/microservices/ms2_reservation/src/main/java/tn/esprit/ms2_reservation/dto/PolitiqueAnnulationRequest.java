package tn.esprit.ms2_reservation.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

@Schema(description = "Politique d'annulation")
public record PolitiqueAnnulationRequest(
        @Schema(description = "Nom unique de la politique", example = "Flexible")
        @NotBlank String nom,
        @Schema(description = "Annulation gratuite jusqu'à X heures avant le début du jour d'arrivée",
                minimum = "0", example = "48")
        @NotNull @Min(0) Integer delaiGratuitHeures,
        @Schema(description = "Pourcentage du prix total retenu si l'annulation est tardive",
                minimum = "0", maximum = "100", example = "50")
        @NotNull @Min(0) @Max(100) Integer pourcentagePenalite,
        @Schema(description = "Seules les politiques actives peuvent être choisies pour une réservation",
                example = "true")
        @NotNull Boolean active
) {}
