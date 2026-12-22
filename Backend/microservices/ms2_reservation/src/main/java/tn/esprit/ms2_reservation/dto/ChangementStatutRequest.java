
package tn.esprit.ms2_reservation.dto;

import io.swagger.v3.oas.annotations.media.Schema;

@Schema(description = "Raison d'un changement de statut")
public record ChangementStatutRequest(

        @Schema(description = "Raison du changement (facultatif)",
                example = "Changement de programme")
        String motif

) {}
