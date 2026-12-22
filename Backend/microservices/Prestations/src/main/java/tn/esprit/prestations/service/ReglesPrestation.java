package tn.esprit.prestations.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import tn.esprit.prestations.dto.*;
import tn.esprit.prestations.entity.*;

import java.time.*;
import java.time.temporal.ChronoUnit;
import java.util.*;

@Component
public class ReglesPrestation {
    private final ZoneId zone;
    private final long delai;

    public ReglesPrestation(@Value("${prestations.zone:Africa/Tunis}") String zone,
                            @Value("${prestations.annulation-minutes:0}") long delai) {
        this.zone = ZoneId.of(zone);
        if (delai < 0) throw new IllegalArgumentException("Délai négatif");
        this.delai = delai;
    }

    public LocalDateTime maintenant() { return LocalDateTime.now(zone); }
    public long delaiMinutes() { return delai; }
    public LocalDateTime limite(LocalDateTime date) { return date == null ? null : date.minusMinutes(delai); }
    public boolean futur(LocalDateTime date) { return date != null && date.isAfter(maintenant()); }
    public boolean active(Prestation p) { return !Boolean.FALSE.equals(p.getActive()); }

    public boolean modifiable(ReservationPrestation r) {
        return r.getStatut() == StatutReservation.CONFIRMEE && futur(limite(r.debut()))
                && active(r.getPrestation());
    }

    public long reservees(Prestation p, LocalDateTime date, Long ignorer) {
        return p.getReservations().stream()
                .filter(r -> r.getStatut() == StatutReservation.CONFIRMEE)
                .filter(r -> ignorer == null || !ignorer.equals(r.getId()))
                .filter(r -> Objects.equals(r.debut(), date))
                .mapToLong(ReservationPrestation::getNombrePlaces).sum();
    }

    public int restantes(Prestation p, LocalDateTime date, Long ignorer) {
        return (int) Math.max(0, Objects.requireNonNullElse(p.getCapaciteMax(), 0) - reservees(p, date, ignorer));
    }

    private String motifSejour(Prestation p, ReservationResponse s) {
        if (s == null) return null;
        return switch (s.statut()) {
            case "ANNULEE" -> "Ce séjour a été annulé.";
            case "TERMINEE" -> "Ce séjour est terminé.";
            case "REFUSEE", "REJETEE" -> "Cette demande de séjour a été refusée.";
            case "EN_ATTENTE", "EN_ATTENTE_CONFIRMATION" -> "Vous pourrez réserver dès la confirmation du séjour.";
            case "CONFIRMEE" -> !p.getHebergementId().equals(s.identifiantHebergement())
                    ? "Cette activité est proposée dans une autre maison." : null;
            default -> "Ce séjour ne permet pas encore de réserver.";
        };
    }

    // Même décision pour le catalogue, les cartes de séjour, le devis et l'écriture.
    public ChoixSejour choix(Prestation p, ReservationResponse s,
                              List<ReservationPrestation> agenda, Long ignorer) {
        String motif = motifSejour(p, s);
        var horaires = p.horaires().stream()
                .filter(d -> !d.toLocalDate().isBefore(s.dateArrivee())
                        && !d.toLocalDate().isAfter(s.dateDepart()))
                .map(d -> creneau(p, d, agenda, ignorer)).toList();
        if (motif == null && horaires.isEmpty()) motif = "Aucun horaire ne correspond aux dates de ce séjour.";
        if (motif == null && horaires.stream().noneMatch(c -> c.motif() == null)) {
            var raisons = horaires.stream().map(CreneauDTO::motif).distinct().toList();
            motif = raisons.size() == 1 ? raisons.get(0) : "Aucun créneau disponible pour ce séjour.";
        }
        return new ChoixSejour(s.identifiant(), s.identifiantHebergement(), s.dateArrivee(), s.dateDepart(),
                s.voyageurs() == null ? null : s.voyageurs().size(), s.personnes(), s.statut(), motif, horaires);
    }

    public CreneauDTO creneau(Prestation p, LocalDateTime date, List<ReservationPrestation> agenda, Long ignorer) {
        int libres = restantes(p, date, ignorer);
        String motif = null;
        if (!active(p) || p.getPrix() == null || p.getPrix().signum() < 0)
            motif = "Les réservations sont suspendues pour cette activité.";
        else if (!futur(date)) motif = "Cet horaire est passé.";
        else if (libres == 0) motif = "Ce créneau est complet.";
        else for (var r : agenda) {
            if (ignorer != null && ignorer.equals(r.getId())) continue;
            if (r.getStatut() == StatutReservation.CONFIRMEE && r.debut() != null &&
                    date.truncatedTo(ChronoUnit.MINUTES).equals(r.debut().truncatedTo(ChronoUnit.MINUTES))) {
                motif = p.getId().equals(r.getPrestation().getId())
                        ? "Vous avez déjà réservé ce créneau. Modifiez les places dans Mes prestations."
                        : "Vous avez déjà une activité à cette heure.";
                break;
            }
        }
        return new CreneauDTO(date, libres, motif, limite(date));
    }
}
