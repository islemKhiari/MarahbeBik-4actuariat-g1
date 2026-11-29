package tn.esprit.ms2_reservation.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotBlank;

@Schema(description = "Informations sur l'auteur et la raison d'un changement de statut")
public record ChangementStatutRequest(
        @Schema(description = "Identifiant de l'utilisateur à l'origine du changement (Keycloak)",
                example = "user-123")
        @NotBlank String modifiePar,
        @Schema(description = "Raison du changement (facultatif)", example = "Changement de programme")
        String motif
) {}

