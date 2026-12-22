package tn.esprit.ms2_reservation.dto;

import io.swagger.v3.oas.annotations.media.Schema;

@Schema(description = "Politique d'annulation")
public record PolitiqueAnnulationResponse(
        @Schema(example = "1") Long identifiant,
        @Schema(example = "Flexible") String nom,
        @Schema(description = "Annulation gratuite jusqu'à X heures avant le début du jour d'arrivée",
                example = "48") Integer delaiGratuitHeures,
        @Schema(description = "Pourcentage du prix total retenu si l'annulation est tardive", example = "50")
        Integer pourcentagePenalite,
        @Schema(example = "true") Boolean active
) {}
