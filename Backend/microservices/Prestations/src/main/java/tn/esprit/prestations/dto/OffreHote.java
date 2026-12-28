package tn.esprit.prestations.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record OffreHote(PrestationDTO prestation, List<Inscription> reservations) {
    // Le tableau de bord ne donne pas accès au compte ni au dossier du séjour.
    public record Inscription(String nomVoyageur, List<String> participants, int nombrePlaces,
                              LocalDateTime creneau, BigDecimal prixTotal, String statut, boolean terminee, List<String> invites) {}
}
