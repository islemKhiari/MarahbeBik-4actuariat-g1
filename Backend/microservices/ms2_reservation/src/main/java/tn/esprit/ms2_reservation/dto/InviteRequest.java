package tn.esprit.ms2_reservation.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

@Schema(description = "Personne qui séjourne dans la chambre")
public record InviteRequest(
        @Schema(example = "Ali Ben Salah") @NotBlank String nomComplet,
        @Schema(minimum = "0", maximum = "120", example = "32") @NotNull @Min(0) @Max(120) Integer age
) {}
