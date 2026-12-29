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
    public Instant utc(LocalDateTime date) {
        return date == null ? null : date.atZone(zone).toInstant();
    }

    public LocalDateTime fin(ReservationPrestation r) {
        return r.debut() == null || r.getDureeMinutes() == null ? null : r.debut().plusMinutes(r.getDureeMinutes());
    }

    public boolean terminee(ReservationPrestation r) {
        var fin = fin(r);
        return r.debut() != null && !futur(fin == null ? r.debut() : fin);
    }

    // Les intervalles sont semi-ouverts. Une durée inconnue occupe sa seule minute de départ.
    private boolean chevauche(LocalDateTime date, Integer duree, ReservationPrestation autre) {
        var debut = date.truncatedTo(ChronoUnit.MINUTES);
        var second = autre.debut().truncatedTo(ChronoUnit.MINUTES);
        return debut.isBefore(second.plusMinutes(Objects.requireNonNullElse(autre.getDureeMinutes(), 1)))
                && second.isBefore(debut.plusMinutes(Objects.requireNonNullElse(duree, 1)));
    }

    static final long JOUR = 24 * 60;
    static final long AN = 365 * JOUR;

    public long annulation(Prestation p) {
        return Math.max(JOUR, Objects.requireNonNullElse(p.getDelaiAnnulationMinutes(), delai));
    }

    // Un mois est calendaire. Le 31 mars à 10 h donne le dernier jour de février à 10 h.
    private LocalDateTime echeance(LocalDateTime debut, Long minutes, Integer mois) {
        if (debut == null) return null;
        if (mois != null && mois > 0) return debut.minusMonths(mois);
        return debut.minusMinutes(Math.max(JOUR, Objects.requireNonNullElse(minutes, delai)));
    }

    public boolean annulable(ReservationPrestation r) {
        var limite = limiteAnnulation(r);
        return r.getStatut() == StatutReservation.CONFIRMEE && r.getArriveeLe() == null
                && limite != null && !maintenant().isAfter(limite);
    }
    public long modification(Prestation p) { return Objects.requireNonNullElse(p.getDelaiModificationMinutes(), delai); }
    public int maxInvites(Prestation p) {
        return Objects.requireNonNullElse(p.getMaxInvites(), Math.max(0, Objects.requireNonNullElse(p.getCapaciteMax(), 1) - 1));
    }
    public LocalDateTime limiteAnnulation(ReservationPrestation r) {
        return echeance(r.debut(),r.getDelaiAnnulationMinutes(),r.getDelaiAnnulationMois());
    }
    public LocalDateTime limiteModification(ReservationPrestation r) {
        return r.debut() == null ? null : r.debut().minusMinutes(Objects.requireNonNullElse(r.getDelaiModificationMinutes(), delai));
    }
    public String motifModification(ReservationPrestation r) {
        if (r.getStatut() != StatutReservation.CONFIRMEE) return "Réservation annulée.";
        if (r.getArriveeLe() != null) return "Arrivée enregistrée.";
        if (!futur(r.debut())) return "L’activité a déjà commencé.";
        if (!futur(limiteModification(r))) return "Le délai de modification est dépassé.";
        return active(r.getPrestation()) ? null : "Les inscriptions à cette activité sont suspendues.";
    }
    public boolean futur(LocalDateTime date) { return date != null && date.isAfter(maintenant()); }
    public boolean active(Prestation p) { return p.getMotifSuspension() == null && !Boolean.FALSE.equals(p.getActive()); }

    public boolean modifiable(ReservationPrestation r) {
        return motifModification(r) == null;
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
                        && !d.toLocalDate().isAfter(s.dateDepart())
                        && (p.getDureeMinutes() == null ||
                            !d.plusMinutes(p.getDureeMinutes()).isAfter(s.dateDepart().plusDays(1).atStartOfDay())))
                .map(d -> creneau(p, d, agenda, ignorer)).toList();
        if (motif == null && horaires.isEmpty()) motif = "Aucun horaire ne correspond aux dates de ce séjour.";
        if (motif == null && horaires.stream().noneMatch(c -> c.motif() == null)) {
            var raisons = horaires.stream().map(CreneauDTO::motif).distinct().toList();
            motif = raisons.size() == 1 ? raisons.get(0) : "Aucun créneau disponible pour ce séjour.";
        }
        return new ChoixSejour(s.identifiant(), s.identifiantHebergement(), s.dateArrivee(), s.dateDepart(),
                s.voyageurs() == null ? null : s.voyageurs().size(), s.personnes(), s.statut(), motif, horaires, maxInvites(p));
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
                    chevauche(date, p.getDureeMinutes(), r)) {
                motif = date.equals(r.debut()) && p.getId().equals(r.getPrestation().getId())
                        ? "Vous avez déjà réservé ce créneau. Retrouvez-le dans Mes prestations."
                        : "Cet horaire chevauche une activité déjà réservée.";
                break;
            }
        }
        var enEdition = ignorer == null ? null : agenda.stream()
                .filter(r -> ignorer.equals(r.getId())).findFirst().orElse(null);
        long annulation = enEdition == null ? annulation(p)
                : Objects.requireNonNullElse(enEdition.getDelaiAnnulationMinutes(), delai);
        long modification = enEdition == null ? modification(p)
                : Objects.requireNonNullElse(enEdition.getDelaiModificationMinutes(), delai);
        Integer mois = enEdition == null ? p.getDelaiAnnulationMois() : enEdition.getDelaiAnnulationMois();
        return new CreneauDTO(date, libres, motif, echeance(date,annulation,mois), date.minusMinutes(modification));
    }
}
