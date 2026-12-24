package tn.esprit.ms2_reservation.service;

import feign.FeignException;
import lombok.RequiredArgsConstructor;
import tn.esprit.ms2_reservation.event.SejourTermineEvent;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import io.github.resilience4j.circuitbreaker.CircuitBreaker;
import io.github.resilience4j.circuitbreaker.CircuitBreakerRegistry;
import io.github.resilience4j.circuitbreaker.CallNotPermittedException;
import java.util.function.Supplier;
import tn.esprit.ms2_reservation.client.HebergementClient;
import tn.esprit.ms2_reservation.client.HebergementClient.ChambreDistante;
import tn.esprit.ms2_reservation.client.HebergementClient.EquipementDistant;
import tn.esprit.ms2_reservation.client.HebergementClient.MaisonDistante;

import tn.esprit.ms2_reservation.dto.ChangementStatutRequest;
import tn.esprit.ms2_reservation.dto.ReservationCompletedEventDTO;
import tn.esprit.ms2_reservation.dto.ReservationRequest;
import tn.esprit.ms2_reservation.dto.ReservationResponse;

import tn.esprit.ms2_reservation.entity.HistoriqueStatut;
import tn.esprit.ms2_reservation.entity.Reservation;
import tn.esprit.ms2_reservation.entity.StatutReservation;

import tn.esprit.ms2_reservation.event.HebergementSupprimeEvent;
import tn.esprit.ms2_reservation.event.ReservationAnnuleeEvent;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.access.AccessDeniedException;
import tn.esprit.ms2_reservation.exception.RequeteInvalideException;
import tn.esprit.ms2_reservation.exception.RessourceIntrouvableException;
import tn.esprit.ms2_reservation.exception.ServiceIndisponibleException;

import tn.esprit.ms2_reservation.mapper.Mapper;
import tn.esprit.ms2_reservation.repository.ReservationRepository;
import tn.esprit.ms2_reservation.producer.ReservationProducer;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Objects;
import java.util.UUID;
@Service
@RequiredArgsConstructor
@Transactional
public class ReservationService {

    private final ReservationRepository reservationRepository;
    private final PolitiqueAnnulationService politiqueService;
    private final BlocDisponibiliteService blocService;
    private final HebergementClient hebergementClient;
    private final CircuitBreakerRegistry circuitBreakerRegistry;
    private final ReservationProducer reservationProducer;
    private final ApplicationEventPublisher eventPublisher;

    // ==========================================
    // LISTER LES RESERVATIONS
    // ==========================================

    @Transactional(readOnly = true)
    public List<ReservationResponse> lister(
            String voyageurId,
            String hoteId,
            StatutReservation statut,
            Authentication authentication) {

        String username = authentication.getName();

        List<Reservation> reservations;

        if (estAdmin(authentication)) {

            if (voyageurId != null) {
                reservations = reservationRepository
                        .findByIdentifiantVoyageur(voyageurId);
            } else if (hoteId != null) {
                reservations = reservationRepository
                        .findByIdentifiantHote(hoteId);
            } else {
                reservations = reservationRepository.findAll();
            }

            if (voyageurId != null && hoteId != null) {
                reservations = reservations.stream()
                        .filter(r -> Objects.equals(
                                r.getIdentifiantHote(), hoteId))
                        .toList();
            }

        } else if (aRole(authentication, "VOYAGEUR")) {

            reservations = reservationRepository
                    .findByIdentifiantVoyageur(username);

        } else if (aRole(authentication, "HOTE")) {

            reservations = reservationRepository
                    .findByIdentifiantHote(username);

        } else {
            throw new AccessDeniedException("Accès refusé");
        }

        return reservations.stream()
                .filter(r -> statut == null || r.getStatut() == statut)
                .map(Mapper::toReservationResponse)
                .toList();
    }

    // ==========================================
    // TROUVER UNE RESERVATION
    // ==========================================

    @Transactional(readOnly = true)
    public ReservationResponse trouver(Long id, Authentication authentication) {
        Reservation reservation = chercher(id);
        verifierAccesReservation(reservation, authentication);
        return Mapper.toReservationResponse(reservation);
    }

    // ==========================================
    // CREATION RESERVATION
    // COMMUNICATION SYNCHRONE MS2 -> MS1
    // ==========================================

    public ReservationResponse creer(
            ReservationRequest request,String voyageurConnecte) {

        if (request.dateArrivee().isBefore(
                LocalDate.now(ZoneOffset.UTC))) {

            throw new RequeteInvalideException(
                    "dateArrivee ne peut pas etre dans le passe");
        }

        if (!request.dateDepart().isAfter(
                request.dateArrivee())) {

            throw new RequeteInvalideException(
                    "dateDepart doit etre apres dateArrivee");
        }

        MaisonDistante maison =
                chargerMaison(request.identifiantHebergement());

        ChambreDistante chambre = maison.chambres().stream()
                .filter(c -> Objects.equals(
                        c.id(),
                        request.identifiantChambre()))
                .findFirst()
                .orElseThrow(() ->
                        new RessourceIntrouvableException(
                                "Chambre "
                                        + request.identifiantChambre()
                                        + " introuvable dans l'hebergement "
                                        + request.identifiantHebergement()));

        if (request.voyageurs().size() > chambre.capacite()) {

            throw new RequeteInvalideException(
                    "Capacite de la chambre depassee : "
                            + request.voyageurs().size()
                            + " voyageurs pour "
                            + chambre.capacite()
                            + " places");
        }

        // Verrou par chambre

        blocService.verrouillerChambre(chambre.id());

        if (!blocService.estDisponible(
                chambre.id(),
                request.dateArrivee(),
                request.dateDepart())) {

            throw new RequeteInvalideException(
                    "La chambre n'est pas disponible sur cette periode");
        }

        Reservation reservation = new Reservation();

        reservation.setIdentifiantHebergement(maison.id());
        reservation.setIdentifiantChambre(chambre.id());

        reservation.setIdentifiantVoyageur(
                voyageurConnecte);

        reservation.setIdentifiantHote(
                maison.proprietaireId());

        reservation.setDateArrivee(request.dateArrivee());
        reservation.setDateDepart(request.dateDepart());

        reservation.setPrixTotal(
                calculerPrixTotal(
                        chambre,
                        request.dateArrivee(),
                        request.dateDepart()));

        reservation.setStatut(
                StatutReservation.CONFIRMEE);

        reservation.setPolitiqueAnnulation(
                politiqueService.choisirPourReservation(
                        request.politiqueAnnulationId()));

        request.voyageurs().forEach(v ->
                reservation.ajouterVoyageur(
                        Mapper.toEntity(v)));

        reservation.ajouterHistorique(
                ligneHistorique(
                        null,
                        StatutReservation.CONFIRMEE,
                        voyageurConnecte,
                        "Creation de la reservation"));

        Reservation enregistree =
                reservationRepository.save(reservation);

        blocService.bloquerPourReservation(
                chambre.id(),
                enregistree.getIdentifiant(),
                request.dateArrivee(),
                request.dateDepart());

        return Mapper.toReservationResponse(enregistree);
    }
    private Reservation chercherAvecVerrou(Long id) {
        return reservationRepository.trouverParIdAvecVerrou(id)
                .orElseThrow(() ->
                        new RessourceIntrouvableException(
                                "Reservation introuvable : " + id
                        ));
    }

    // ==========================================
    // ANNULATION RESERVATION
    // COMMUNICATION ASYNCHRONE MS2 -> MS3
    // ==========================================

    public ReservationResponse annuler(
            Long id,
            ChangementStatutRequest request,
            Authentication authentication) {

        if (!estAdmin(authentication) && !aRole(authentication, "VOYAGEUR")) {
            throw new AccessDeniedException("Seul le voyageur peut annuler cette réservation");
        }

        Reservation reservation = chercherAvecVerrou(id);
        verifierAccesReservation(reservation, authentication);

        StatutReservation ancien = reservation.getStatut();

        // Annulation du sejour
        reservation.annuler();

        // Historique
        reservation.ajouterHistorique(
                ligneHistorique(
                        ancien,
                        reservation.getStatut(),
                        authentication.getName(),
                        request.motif()));

        // Liberation de la chambre
        blocService.libererPourReservation(id);

        // Evenement RabbitMQ vers MS3
        ReservationAnnuleeEvent event = new ReservationAnnuleeEvent(
                UUID.randomUUID().toString(),
                "SEJOUR_ANNULE",
                reservation.getIdentifiant(),
                reservation.getIdentifiantHebergement(),
                reservation.getIdentifiantVoyageur()
        );

        eventPublisher.publishEvent(event);

        return Mapper.toReservationResponse(reservation);
    }

    // ==========================================
    // TERMINER UNE RESERVATION
    // COMMUNICATION ASYNCHRONE MS2 -> MS4
    // ==========================================

    public ReservationResponse terminer(
            Long id,
            ChangementStatutRequest request,
            Authentication authentication) {

        if (!estAdmin(authentication) && !aRole(authentication, "HOTE")) {
            throw new AccessDeniedException(
                    "Seul l'hôte peut terminer cette réservation");
        }

        Reservation reservation = chercherAvecVerrou(id);

        verifierAccesReservation(reservation, authentication);

        StatutReservation ancien = reservation.getStatut();

        reservation.terminer();

        reservation.ajouterHistorique(
                ligneHistorique(
                        ancien,
                        reservation.getStatut(),
                        authentication.getName(),
                        request.motif()));

        // Evenement RabbitMQ vers MS4 (sejour termine)
        SejourTermineEvent event = new SejourTermineEvent(
                UUID.randomUUID().toString(),
                "SEJOUR_TERMINE",
                reservation.getIdentifiant(),
                reservation.getIdentifiantHebergement(),
                reservation.getIdentifiantVoyageur(),
                reservation.getDateDepart()
        );

        eventPublisher.publishEvent(event);

        return Mapper.toReservationResponse(reservation);
    }

    // ==========================================
    // RECHERCHER UNE RESERVATION
    // ==========================================

    private Reservation chercher(Long id) {

        return reservationRepository.findById(id)
                .orElseThrow(() ->
                        new RessourceIntrouvableException(
                                "Reservation introuvable : " + id));
    }

    // ==========================================
    // COMMUNICATION SYNCHRONE OPENFEIGN MS1
    // ==========================================

    private MaisonDistante chargerMaison(Long maisonId) {

        CircuitBreaker circuitBreaker =
                circuitBreakerRegistry.circuitBreaker("hebergement");

        try {
            Supplier<MaisonDistante> supplier =
                    CircuitBreaker.decorateSupplier(
                            circuitBreaker,
                            () -> hebergementClient.trouverMaison(maisonId)
                    );

            return supplier.get();

        } catch (FeignException.NotFound e) {

            throw new RessourceIntrouvableException(
                    "Hebergement introuvable : " + maisonId
            );

        } catch (CallNotPermittedException e) {

            throw new ServiceIndisponibleException(
                    "Circuit ouvert : le service hebergement est indisponible"
            );

        } catch (FeignException e) {

            throw new ServiceIndisponibleException(
                    "Le service hebergement est indisponible"
            );
        }
    }

    // ==========================================
    // CALCUL DU PRIX TOTAL
    // ==========================================

    private BigDecimal calculerPrixTotal(
            ChambreDistante chambre,
            LocalDate arrivee,
            LocalDate depart) {

        long nuits = ChronoUnit.DAYS.between(
                arrivee, depart);

        BigDecimal supplements =
                chambre.equipements() == null
                        ? BigDecimal.ZERO
                        : chambre.equipements().stream()
                        .map(EquipementDistant::supplement)
                        .filter(Objects::nonNull)
                        .reduce(BigDecimal.ZERO, BigDecimal::add);

        return chambre.prixParNuit()
                .add(supplements)
                .multiply(BigDecimal.valueOf(nuits))
                .setScale(
                        2,
                        java.math.RoundingMode.HALF_UP);
    }

    // ==========================================
    // HISTORIQUE DES CHANGEMENTS DE STATUT
    // ==========================================

    private HistoriqueStatut ligneHistorique(
            StatutReservation ancien,
            StatutReservation nouveau,
            String modifiePar,
            String motif) {

        HistoriqueStatut ligne =
                new HistoriqueStatut();

        ligne.setAncienStatut(ancien);
        ligne.setNouveauStatut(nouveau);
        ligne.setModifieLe(Instant.now());
        ligne.setModifiePar(modifiePar);
        ligne.setMotif(motif);

        return ligne;
    }
    private boolean aRole(Authentication authentication, String role) {
        return authentication.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .anyMatch(authority -> authority.equals("ROLE_" + role));
    }

    private boolean estAdmin(Authentication authentication) {
        return aRole(authentication, "ADMIN");
    }

    private void verifierAccesReservation(
            Reservation reservation,
            Authentication authentication) {

        if (estAdmin(authentication)) {
            return;
        }

        String username = authentication.getName();

        if (aRole(authentication, "VOYAGEUR")
                && Objects.equals(reservation.getIdentifiantVoyageur(), username)) {
            return;
        }

        if (aRole(authentication, "HOTE")
                && Objects.equals(reservation.getIdentifiantHote(), username)) {
            return;
        }

        throw new AccessDeniedException(
                "Vous n'avez pas accès à cette réservation");
    }

    // ==========================================
    // VERIFICATION RESERVATIONS ACTIVES (MS1 -> MS2)
    // ==========================================

    @Transactional(readOnly = true)
    public boolean aReservationsActivesPourMaison(Long maisonId) {
        return reservationRepository.existsByIdentifiantHebergementAndStatut(
                maisonId, StatutReservation.CONFIRMEE);
    }

    @Transactional(readOnly = true)
    public boolean aReservationsActivesPourChambre(Long chambreId) {
        return reservationRepository.existsByIdentifiantChambreAndStatut(
                chambreId, StatutReservation.CONFIRMEE);
    }

    // ==========================================
    // ANNULATION AUTOMATIQUE (MS1 -> MS2)
    // ==========================================

    @Transactional
    public int annulerReservationsPourHebergementSupprime(HebergementSupprimeEvent event) {

        // Aucun JWT requis pour le consommateur RabbitMQ
        List<Reservation> reservations = "CHAMBRE_SUPPRIMEE".equals(event.eventType())
                ? reservationRepository.findByIdentifiantChambre(event.chambreId())
                : reservationRepository.findByIdentifiantHebergement(event.maisonId());

        String motif = "CHAMBRE_SUPPRIMEE".equals(event.eventType())
                ? "Chambre supprimée dans MS1 (id=" + event.chambreId() + ")"
                : "Maison supprimée dans MS1 (id=" + event.maisonId() + ")";

        int compteur = 0;

        for (Reservation reservation : reservations) {

            if (reservation.getStatut() != StatutReservation.CONFIRMEE) {
                continue;
            }

            StatutReservation ancien = reservation.getStatut();
            reservation.setStatut(StatutReservation.ANNULEE);
            reservation.setDateAnnulation(Instant.now());
            reservation.setMontantPenalite(BigDecimal.ZERO.setScale(2));
            reservation.ajouterHistorique(
                    ligneHistorique(ancien, StatutReservation.ANNULEE, "system-ms1", motif));

            blocService.libererPourReservation(reservation.getIdentifiant());
            compteur++;
        }

        return compteur;
    }
}