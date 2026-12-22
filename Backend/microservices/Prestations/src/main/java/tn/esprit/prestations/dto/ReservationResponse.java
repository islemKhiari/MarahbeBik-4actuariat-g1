package tn.esprit.prestations.dto;

import java.time.LocalDate;
import java.util.List;
import java.util.Objects;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

@JsonIgnoreProperties(ignoreUnknown = true)
public record ReservationResponse(

        Long identifiant,
        Long identifiantHebergement,
        String identifiantVoyageur,
        LocalDate dateArrivee,
        LocalDate dateDepart,
        String statut,
        List<Invite> voyageurs

) {
    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Invite(String nomComplet) {}

    public List<String> personnes() {
        return voyageurs == null ? List.of() : voyageurs.stream()
                .filter(Objects::nonNull).map(Invite::nomComplet)
                .filter(n -> n != null && !n.isBlank() && n.length() <= 255)
                .filter(n -> !n.matches("(?i)[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}"))
                .distinct().toList();
    }
}
