package tn.esprit.prestations.service;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import tn.esprit.prestations.dto.*;
import tn.esprit.prestations.entity.*;
import tn.esprit.prestations.event.HebergementSupprimeEvent;
import tn.esprit.prestations.event.ReservationAnnuleeEvent;
import tn.esprit.prestations.exception.ConflictException;
import tn.esprit.prestations.exception.ResourceNotFoundException;
import tn.esprit.prestations.exception.ServiceIndisponibleException;
import tn.esprit.prestations.feignClient.ReservationClient;
import tn.esprit.prestations.mapper.PrestationMapper;
import tn.esprit.prestations.mapper.ReservationPrestationMapper;
import tn.esprit.prestations.repository.*;

import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Collectors;
import java.util.Objects;

@Service
@Transactional(isolation = Isolation.READ_COMMITTED)
@RequiredArgsConstructor
public class ReservationPrestationService {
    private final ReservationPrestationRepository reservations;
    private final PrestationRepository prestations;
    private final VerrouVoyageurRepository verrous;
    private final ReservationPrestationMapper mapper;
    private final ReservationClient ms2;
    private final PrestationMapper offres;
    private final ReglesPrestation regles;

    private ResponseStatusException interdit() {
        return new ResponseStatusException(HttpStatus.FORBIDDEN, "Vous ne pouvez pas accéder à cette réservation.");
    }

    private JwtAuthenticationToken identite() {
        if (SecurityContextHolder.getContext().getAuthentication() instanceof JwtAuthenticationToken jwt)
            return jwt;
        throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Veuillez vous connecter.");
    }

    private boolean role(String role) {
        return identite().getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_" + role));
    }

    private String voyageur() {
        String nom = identite().getToken().getClaimAsString("preferred_username");
        if (!role("VOYAGEUR") || nom == null || nom.isBlank()) throw interdit();
        return nom;
    }

    private void verifierAcces(String nom) {
        if (!role("ADMIN") && !voyageur().equals(nom)) throw interdit();
    }

    private Long valide(Long id) {
        if (id == null || id <= 0) throw new IllegalArgumentException("Référence invalide.");
        return id;
    }

    private Prestation offre(Long id, boolean verrou) {
        valide(id);
        return (verrou ? prestations.findByIdForUpdate(id) : prestations.findById(id))
                .orElseThrow(() -> new ResourceNotFoundException("Prestation", id));
    }

    private ReservationPrestation reservation(Long id, boolean verrou) {
        valide(id);
        var r = (verrou ? reservations.findByIdForUpdate(id) : reservations.findById(id))
                .orElseThrow(() -> new ResourceNotFoundException("Réservation", id));
        verifierAcces(r.getVoyageurId());
        return r;
    }

    private void verifierReponse(ReservationResponse s) {
        if (s == null || s.identifiant() == null || s.identifiantHebergement() == null ||
                s.identifiantVoyageur() == null || s.dateArrivee() == null || s.dateDepart() == null ||
                s.dateDepart().isBefore(s.dateArrivee()) || s.statut() == null)
            throw new ServiceIndisponibleException("Impossible de vérifier le séjour pour le moment.");
    }

    private ReservationResponse sejour(Long id, String nom) {
        var s = ms2.findById(valide(id));
        verifierReponse(s);
        if (!id.equals(s.identifiant()) || !nom.equals(s.identifiantVoyageur())) throw interdit();
        return s;
    }

    private List<ReservationPrestation> agenda(String nom) {
        return reservations.findByVoyageurIdAndStatut(nom, StatutReservation.CONFIRMEE);
    }

    private List<ReservationResponse> mesSejours(String nom) {
        var sejours = ms2.lister();
        if (sejours == null) throw new ServiceIndisponibleException("Vos séjours sont momentanément indisponibles.");
        sejours.forEach(this::verifierReponse);
        return sejours.stream().filter(s -> nom.equals(s.identifiantVoyageur())).toList();
    }

    @Transactional(readOnly = true)
    public List<SejourCatalogue> sejoursCatalogue() {
        String nom = voyageur();
        var aujourdHui = regles.maintenant().toLocalDate();
        var sejours = mesSejours(nom).stream().filter(s -> "CONFIRMEE".equals(s.statut())
                        && !s.dateDepart().isBefore(aujourdHui))
                .sorted(Comparator.comparing(ReservationResponse::dateArrivee)).toList();
        if (sejours.isEmpty()) return List.of();

        var agenda = agenda(nom);
        var maisons = sejours.stream().map(ReservationResponse::identifiantHebergement).distinct().toList();
        var parMaison = prestations.findByHebergementIdIn(maisons).stream()
                .filter(regles::active).collect(Collectors.groupingBy(Prestation::getHebergementId));
        return sejours.stream().map(s -> {
            long nombre = parMaison.getOrDefault(s.identifiantHebergement(), List.of()).stream()
                    .filter(p -> regles.choix(p, s, agenda, null).motif() == null).count();
            return new SejourCatalogue(s.identifiant(), s.identifiantHebergement(), s.dateArrivee(), s.dateDepart(),
                    s.voyageurs() == null ? null : s.voyageurs().size(), nombre);
        }).toList();
    }

    @Transactional(readOnly = true)
    public List<ChoixSejour> sejours(Long prestationId) {
        String nom = voyageur();
        var p = offre(prestationId, false);
        var sejours = mesSejours(nom);
        var agenda = agenda(nom);
        return sejours.stream().map(s -> regles.choix(p, s, agenda, null)).toList();
    }

    @Transactional(readOnly = true)
    public List<PrestationDTO> disponibles(Long sejourId) {
        return disponibles(sejourId,null);
    }

    @Transactional(readOnly = true)
    public List<PrestationDTO> disponibles(Long sejourId, Integer places) {
        if (places!=null && places<1) throw new IllegalArgumentException("Groupe invalide.");
        String nom = voyageur();
        var s = sejour(sejourId, nom);
        var agenda = agenda(nom);
        return prestations.findByHebergementId(s.identifiantHebergement()).stream()
                .filter(p -> regles.active(p))
                .map(p -> {
                    var choix = regles.choix(p, s, agenda, null);
                    if (choix.motif() != null) return null;
                    var dto = offres.toDTO(p);
                    if (places==null) dto.setCreneaux(choix.creneaux());
                    else {
                        int residents = s.voyageurs()==null ? 1 : Math.max(1,s.voyageurs().size());
                        if (places-residents > regles.maxInvites(p)) return null;
                        var libres = choix.creneaux().stream()
                                .filter(c -> c.motif()==null && c.placesRestantes()>=places).toList();
                        if (libres.isEmpty()) return null;
                        dto.setCreneaux(libres);
                    }
                    return dto;
                }).filter(Objects::nonNull).toList();
    }

    @Transactional(readOnly = true)
    public ReservationPrestationDTO devis(ReservationPrestationDTO dto) {
        return mapper.toDTO(preparer(dto, null, false));
    }

    public Billet billet(Long id) {
        String titulaire = voyageur();
        var r = reservation(id, true);
        if (!titulaire.equals(r.getVoyageurId())) throw interdit();
        if (r.getStatut() != StatutReservation.CONFIRMEE || regles.terminee(r) || r.getArriveeLe() != null)
            throw new ConflictException("Ce billet n’est plus disponible.");
        if (r.getCodeEntree() == null)
            r.setCodeEntree(java.util.UUID.randomUUID().toString().replace("-", "").substring(0,20).toUpperCase(java.util.Locale.ROOT));
        return Billet.creer(r);
    }

    public ReservationPrestationDTO ajouterReservation(ReservationPrestationDTO dto) {
        return mapper.toDTO(reservations.save(preparer(dto, null, true)));
    }

    @Transactional(readOnly = true)
    public ChoixSejour optionsModification(Long id) {
        var nom = voyageur();
        var r = reservation(id, false);
        if (!nom.equals(r.getVoyageurId())) throw interdit();
        if (!regles.modifiable(r))
            throw new ConflictException("Cette réservation ne peut plus être modifiée.");
        var s = sejour(r.getReservationSejourId(), nom);
        return regles.choix(r.getPrestation(), s, agenda(nom), r.getId());
    }

    public ReservationPrestationDTO modifierReservation(Long id, ReservationPrestationDTO dto) {
        if (role("ADMIN") && "ANNULEE".equals(dto.getStatut())) return annulerReservation(id);
        String titulaire = reservations.titulaire(valide(id))
                .orElseThrow(() -> new ResourceNotFoundException("Réservation", id));
        verifierAcces(titulaire);
        verrous.verrouiller(titulaire);
        var r = reservation(id, true);
        if (dto.getRevision() != null && dto.getRevision() != r.revisionActuelle())
            throw new ConflictException("Cette réservation a déjà changé. Actualisez vos prestations.");
        if (!role("ADMIN") && !r.getReservationSejourId().equals(dto.getReservationSejourId())) throw interdit();
        return mapper.toDTO(preparer(dto, r, true));
    }

    private ReservationPrestation preparer(ReservationPrestationDTO dto, ReservationPrestation existante,
                                             boolean confirmer) {
        String nom = existante == null ? voyageur() : existante.getVoyageurId();
        if (dto.getVoyageurId() != null && !nom.equals(dto.getVoyageurId())) throw interdit();
        if (dto.getStatut() != null && !"CONFIRMEE".equals(dto.getStatut()))
            throw new IllegalArgumentException("Utilisez l’action d’annulation.");
        if (dto.getNombrePlaces() == null || dto.getNombrePlaces() < 1)
            throw new IllegalArgumentException("Indiquez au moins un participant.");
        if (confirmer && existante == null) verrous.verrouiller(nom);
        var s = sejour(dto.getReservationSejourId(), nom);
        Long id = existante == null ? null : existante.getId();
        Long cible = valide(dto.getPrestationId());
        Long origine = existante == null ? cible : existante.getPrestation().getId();
        if (existante != null && !origine.equals(cible) && !role("ADMIN"))
            throw new ConflictException("Réservez séparément une autre activité.");
        // En cas de transfert entre activités, toujours verrouiller dans le même ordre.
        if (origine < cible) offre(origine, true);
        var p = offre(cible, confirmer);
        if (origine > cible) offre(origine, true);
        if (existante != null && !regles.modifiable(existante))
            throw new ConflictException("Cette réservation ne peut plus être modifiée.");

        LocalDateTime date = dto.getCreneau();
        if (date == null) date = existante != null && origine.equals(cible) ? existante.debut() : p.getDate();
        var choix = regles.choix(p, s, agenda(nom), id);
        if (choix.motif() != null) throw new ConflictException(choix.motif());
        final LocalDateTime debut = date;
        var c = choix.creneaux().stream().filter(h -> h.date().equals(debut)).findFirst()
                .orElseThrow(() -> new ConflictException("Cet horaire ne correspond pas à votre séjour."));
        if (c.motif() != null) throw new ConflictException(c.motif());
        if (dto.getNombrePlaces() > c.placesRestantes())
            throw new ConflictException("Il ne reste que " + c.placesRestantes() + (c.placesRestantes() == 1 ? " place." : " places."));

        var r = existante == null ? new ReservationPrestation() : existante;
        var prix = origine.equals(cible) && r.getPrixUnitaire() != null ? r.getPrixUnitaire() : p.getPrix();
        if (confirmer && dto.getPrixUnitaire() != null && prix.compareTo(dto.getPrixUnitaire()) != 0)
            throw new ConflictException("Le tarif a changé. Vérifiez le nouveau montant avant de confirmer.");
        if (existante == null) {
            r.setDateReservation(regles.maintenant());
            r.setVoyageurId(nom);
            String titulaire = identite().getToken().getClaimAsString("name");
            if (titulaire != null && titulaire.length() <= 255 &&
                    !titulaire.matches("(?i)[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}"))
                r.setNomVoyageur(titulaire);
        }
        var participants = dto.getParticipants() == null ? List.copyOf(r.getParticipants()) : dto.getParticipants();
        if (participants.size() > dto.getNombrePlaces() ||
                participants.stream().distinct().count() != participants.size() ||
                participants.stream().anyMatch(n -> n == null || !s.personnes().contains(n)))
            throw new ConflictException("Vérifiez les noms des participants et le nombre de places.");
        var externes = dto.getInvites() == null ? List.copyOf(r.getInvites()) : dto.getInvites();
        int residents = dto.getNombrePlaces() - externes.size();
        int effectif = s.voyageurs() == null ? 1 : Math.max(1, s.voyageurs().size());
        if (residents < Math.max(1, participants.size()) || residents > effectif || externes.size() > regles.maxInvites(p))
            throw new ConflictException("Vérifiez les places du séjour et le nombre d’invités extérieurs.");
        var noms = new java.util.TreeSet<String>(String.CASE_INSENSITIVE_ORDER);
        s.personnes().forEach(n -> noms.add(n.strip()));
        var invites = new java.util.ArrayList<String>();
        for (String nomInvite : externes) {
            if (nomInvite == null || nomInvite.length() > 100 ||
                    !nomInvite.strip().matches("[\\p{L}][\\p{L}\\p{M} .’'-]{1,99}"))
                throw new ConflictException("Renseignez le nom de chaque invité extérieur.");
            String normalise = nomInvite.strip().replaceAll(" +", " ");
            if (!noms.add(normalise)) throw new ConflictException("Chaque personne doit être inscrite une seule fois.");
            invites.add(normalise);
        }
        if (existante == null || !origine.equals(cible)) {
            r.setDelaiModificationMinutes(regles.modification(p));
            r.setDelaiAnnulationMinutes(regles.annulation(p));
            r.setDelaiAnnulationMois(p.getDelaiAnnulationMois());
        }
        if (existante != null && r.getHistorique().isEmpty()) {
            r.tracer("Inscription initiale", r.getDateReservation());
        }
        r.getInvites().clear();
        r.getInvites().addAll(invites);
        r.getParticipants().clear();
        r.getParticipants().addAll(participants);
        r.setDureeMinutes(p.getDureeMinutes());
        if (confirmer) r.setCodeEntree(null);
        if (confirmer) r.setRevision(r.revisionActuelle() + 1);
        r.setPrixUnitaire(prix);
        r.setNombrePlaces(dto.getNombrePlaces());
        r.setCreneau(debut);
        r.setStatut(StatutReservation.CONFIRMEE);
        r.setReservationSejourId(s.identifiant());
        r.setPrestation(p);
        if (confirmer) r.tracer(existante == null ? "Confirmée" : "Modifiée", regles.maintenant());
        return r;
    }

    @Transactional(readOnly = true)
    public List<ReservationPrestationDTO> mesReservations() {
        return afficherParVoyageur(voyageur());
    }

    @Transactional(readOnly = true)
    public List<ReservationPrestationDTO> afficherReservations() {
        if (!role("ADMIN")) throw interdit();
        return reservations.findAll().stream().map(mapper::toDTO).toList();
    }

    @Transactional(readOnly = true)
    public ReservationPrestationDTO afficherReservationParId(Long id) {
        return mapper.toDTO(reservation(id, false));
    }

    @Transactional(readOnly = true)
    public List<ReservationPrestationDTO> afficherParVoyageur(String nom) {
        verifierAcces(nom);
        return reservations.findByVoyageurId(nom).stream().map(mapper::toDTO).toList();
    }

    @Transactional(readOnly = true)
    public List<ReservationPrestationDTO> afficherParSejour(Long id) {
        String titulaire = role("ADMIN") ? null : voyageur();
        if (titulaire != null) sejour(id, titulaire);
        return reservations.findByReservationSejourId(valide(id)).stream()
                .filter(r -> titulaire == null || titulaire.equals(r.getVoyageurId()))
                .map(mapper::toDTO).toList();
    }

    @Transactional(readOnly = true)
    public ReservationPrestationDetailResponse afficherDetail(Long id) {
        var r = reservation(id, false);
        return new ReservationPrestationDetailResponse(mapper.toDTO(r), offres.toDTO(r.getPrestation()),
                sejour(r.getReservationSejourId(), r.getVoyageurId()));
    }

    public void supprimerReservation(Long id) {
        if (!role("ADMIN")) throw interdit();
        var r = reservation(id, true);
        offre(r.getPrestation().getId(), true);
        reservations.delete(r);
    }

    public ReservationPrestationDTO annulerReservation(Long id) {
        return annulerReservation(id, null);
    }

    public ReservationPrestationDTO annulerReservation(Long id, Long revision) {
        var r = reservation(id, true);
        if (r.getStatut() == StatutReservation.ANNULEE) return mapper.toDTO(r);
        offre(r.getPrestation().getId(), true);
        if (revision != null && revision != r.revisionActuelle())
            throw new ConflictException("Cette réservation a changé. Vérifiez-la avant de l’annuler.");
        if (r.getArriveeLe() != null) throw new ConflictException("L’arrivée est déjà enregistrée.");
        if (!regles.annulable(r))
            throw new ConflictException("La date limite d’annulation est dépassée. Le préavis minimal est de 24 heures.");
        r.setRevision(r.revisionActuelle() + 1);
        r.setStatut(StatutReservation.ANNULEE);
        r.tracer(role("ADMIN") ? "Annulée par l’administration" : "Annulée", regles.maintenant());
        return mapper.toDTO(r);
    }

    public int annulerReservationsParSejour(ReservationAnnuleeEvent event) {
        verrous.verrouiller(event.voyageurId());
        int total = 0;
        for (var r : reservations.findByReservationSejourId(event.reservationSejourId())) {
            if (r.getStatut() == StatutReservation.CONFIRMEE && regles.futur(r.debut())
                    && r.getVoyageurId().equals(event.voyageurId())
                    && r.getPrestation().getHebergementId().equals(event.hebergementId())) {
                r.setRevision(r.revisionActuelle() + 1);
                r.setStatut(StatutReservation.ANNULEE);
                r.tracer("Annulation automatique", regles.maintenant());
                total++;
            }
        }
        return total;
    }

    public int annulerReservationsParHebergement(HebergementSupprimeEvent event) {
        int total = 0;
        for (var r : reservations.findByPrestation_HebergementId(event.maisonId())) {
            if (r.getStatut() == StatutReservation.CONFIRMEE && regles.futur(r.debut())) {
                r.setRevision(r.revisionActuelle() + 1);
                r.setStatut(StatutReservation.ANNULEE);
                r.tracer("Annulation automatique", regles.maintenant());
                total++;
            }
        }
        return total;
    }
}
