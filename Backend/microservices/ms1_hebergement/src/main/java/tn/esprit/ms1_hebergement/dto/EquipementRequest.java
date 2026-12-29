package tn.esprit.ms1_hebergement.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import tn.esprit.ms1_hebergement.entity.TypeEquipement;

import java.math.BigDecimal;

@Schema(description = "Données pour créer ou modifier un équipement")
public record EquipementRequest(
        @Schema(description = "Type d'équipement", example = "PETIT_DEJEUNER")
        @NotNull TypeEquipement type,
        @Schema(description = "Supplément en dinars (0 = inclus dans le prix)", example = "15.00")
        @NotNull @DecimalMin("0.0") BigDecimal supplement
) {}
