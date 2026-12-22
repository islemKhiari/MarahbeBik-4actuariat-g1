package tn.esprit.prestations.dto;

import java.time.LocalDate;

public record ReservationResponse(

        Long identifiant,
        Long identifiantHebergement,
        String identifiantVoyageur,
        LocalDate dateArrivee,
        LocalDate dateDepart,
        String statut

) {
}