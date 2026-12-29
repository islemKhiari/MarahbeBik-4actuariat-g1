package tn.esprit.ms1_hebergement.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

/** Prix par nuit d'une chambre, en dinars et dans une autre devise (prix indicatif). */
public record PrixConvertiResponse(
        Long chambreId,
        BigDecimal prixTnd,
        String devise,
        BigDecimal prixConverti,
        BigDecimal taux,
        LocalDate dateTaux
) {}
