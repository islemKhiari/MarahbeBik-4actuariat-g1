package tn.esprit.ms2_reservation.dto;

import io.swagger.v3.oas.annotations.media.Schema;

@Schema(description = "Personne qui séjourne dans la chambre")
public record InviteResponse(
        @Schema(example = "1") Long identifiant,
        @Schema(example = "Ali Ben Salah") String nomComplet,
        @Schema(example = "32") Integer age
) {}
