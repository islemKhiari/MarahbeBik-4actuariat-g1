package tn.esprit.ms1_hebergement.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import java.math.BigDecimal;
import java.time.LocalDate;

/** Prix par nuit d'une chambre, en dinars et dans une autre devise (prix indicatif). */
@Schema(description = "Prix d'une chambre converti dans une autre devise (indicatif)")
public record PrixConvertiResponse(
        @Schema(description = "Identifiant de la chambre", example = "1")
        Long chambreId,
        @Schema(description = "Prix par nuit en dinars", example = "150.00")
        BigDecimal prixTnd,
        @Schema(description = "Devise demandée", example = "EUR")
        String devise,
        @Schema(description = "Prix converti par nuit", example = "44.31")
        BigDecimal prixConverti,
        @Schema(description = "Valeur de 1 dinar dans la devise", example = "0.29537")
        BigDecimal taux,
        @Schema(description = "Date du taux de change", example = "2026-12-28")
        LocalDate dateTaux
) {}
