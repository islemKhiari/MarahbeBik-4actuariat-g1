package tn.esprit.ms1_hebergement.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import tn.esprit.ms1_hebergement.entity.TypeEquipement;

import java.math.BigDecimal;

@Schema(description = "Équipement proposé dans une chambre")
public record EquipementResponse(
        @Schema(description = "Identifiant de l'équipement", example = "1")
        Long id,
        @Schema(description = "Type d'équipement", example = "PETIT_DEJEUNER")
        TypeEquipement type,
        @Schema(description = "Supplément en dinars (0 = inclus dans le prix)", example = "15.00")
        BigDecimal supplement
) {}
