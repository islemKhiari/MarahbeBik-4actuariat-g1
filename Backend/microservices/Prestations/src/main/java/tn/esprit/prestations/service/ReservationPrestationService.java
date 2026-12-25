package tn.esprit.prestations.service;

import tn.esprit.prestations.dto.ReservationPrestationDTO;
import tn.esprit.prestations.dto.ReservationResponse;
import tn.esprit.prestations.dto.ReservationPrestationDetailResponse;

import tn.esprit.prestations.entity.Prestation;
import tn.esprit.prestations.entity.ReservationPrestation;
import tn.esprit.prestations.entity.StatutReservation;

import tn.esprit.prestations.event.HebergementSupprimeEvent;
import tn.esprit.prestations.event.ReservationAnnuleeEvent;
import tn.esprit.prestations.exception.ConflictException;
import tn.esprit.prestations.exception.ResourceNotFoundException;

import tn.esprit.prestations.feignClient.ReservationClient;
import tn.esprit.prestations.mapper.ReservationPrestationMapper;
import tn.esprit.prestations.mapper.PrestationMapper;

import tn.esprit.prestations.repository.PrestationRepository;
import tn.esprit.prestations.repository.ReservationPrestationRepository;

import feign.FeignException;
import feign.RetryableException;
import feign.codec.DecodeException;

import lombok.AllArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Objects;

@Service
@Transactional(isolation = Isolation.READ_COMMITTED)
@AllArgsConstructor
public class ReservationPrestationService {

    private final ReservationPrestationRepository reservationRepository;
    private final PrestationRepository prestationRepository;
    private final ReservationPrestationMapper reservationMapper;
    private final ReservationClient reservationClient;
    private final PrestationMapper prestationMapper;

    // =====================================================
    // Ajouter une reservation
    // =====================================================

    public ReservationPrestationDTO ajouterReservation(
            ReservationPrestationDTO dto) {

        verifierDonnees(dto);

        // Vérifier l'identité du voyageur connecté
        verifierVoyageur(dto.getVoyageurId());

        // Toute nouvelle réservation doit être confirmée
        if (!"CONFIRMEE".equals(dto.getStatut())) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Une nouvelle reservation doit etre confirmee");
        }

        ReservationPrestation reservation =
                reservationMapper.toEntity(dto);

        Prestation prestation =
                getPrestationForUpdate(dto.getPrestationId());

        // Vérification du séjour dans MS2
        verifierSejour(dto, prestation);

        verifierDoublon(dto, null);

        verifierCapacite(
                dto.getNombrePlaces(),
                prestation,
                null
        );

        reservation.setId(null);
        reservation.setPrestation(prestation);

        prestation.getReservations().add(reservation);

        return reservationMapper.toDTO(
                reservationRepository.save(reservation));
    }

    // =====================================================
    // Afficher toutes les reservations
    // =====================================================

    @Transactional(readOnly = true)
    public List<ReservationPrestationDTO> afficherReservations() {

        verifierAdmin();

        return reservationRepository.findAll()
                .stream()
                .map(reservationMapper::toDTO)
                .toList();
    }

    // =====================================================
    // Afficher une reservation par ID
    // =====================================================

    @Transactional(readOnly = true)
    public ReservationPrestationDTO afficherReservationParId(
            Long id) {

        ReservationPrestation reservation = getReservation(id);

        verifierAccesReservation(reservation);

        return reservationMapper.toDTO(reservation);
    }

    // =====================================================
    // Modifier une reservation avec verrouillage
    // =====================================================

    public ReservationPrestationDTO modifierReservation(
            Long id, ReservationPrestationDTO dto) {

        verifierDonnees(dto);

        ReservationPrestation reservation =
                getReservationForUpdate(id);

        // Contrôle de propriété
        verifierAccesReservation(reservation);

        // Interdire le changement d'identité
        if (!Objects.equals(
                reservation.getVoyageurId(),
                dto.getVoyageurId())) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Le voyageur d'une reservation ne peut pas etre modifie");
        }

        // Règles applicables au voyageur
        if (!estAdmin()) {

            verifierVoyageur(dto.getVoyageurId());

            if (reservation.getStatut()
                    != StatutReservation.CONFIRMEE) {

                throw new ConflictException(
                        "Seule une reservation confirmee "
                                + "peut etre modifiee");
            }

            if (!"CONFIRMEE".equals(dto.getStatut())) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "Utilisez l'endpoint d'annulation "
                                + "pour annuler la reservation");
            }

            if (!Objects.equals(
                    reservation.getReservationSejourId(),
                    dto.getReservationSejourId())) {

                throw new ResponseStatusException(
                        HttpStatus.FORBIDDEN,
                        "Le sejour d'une reservation ne peut pas etre modifie");
            }
        }

        Prestation anciennePrestation =
                reservation.getPrestation();

        Long anciennePrestationId =
                anciennePrestation.getId();

        Long nouvellePrestationId =
                dto.getPrestationId();

        Prestation nouvellePrestation;

        // Verrouiller les prestations dans un ordre stable
        if (Objects.equals(
                anciennePrestationId,
                nouvellePrestationId)) {

            nouvellePrestation =
                    getPrestationForUpdate(nouvellePrestationId);

        } else if (anciennePrestationId.compareTo(
                nouvellePrestationId) < 0) {

            getPrestationForUpdate(anciennePrestationId);

            nouvellePrestation =
                    getPrestationForUpdate(nouvellePrestationId);

        } else {

            nouvellePrestation =
                    getPrestationForUpdate(nouvellePrestationId);

            getPrestationForUpdate(anciennePrestationId);
        }

        ReservationPrestation nouvelle =
                reservationMapper.toEntity(dto);

        verifierSejour(dto, nouvellePrestation);

        if (nouvelle.getStatut() != StatutReservation.ANNULEE) {

            verifierDoublon(dto, id);

            verifierCapacite(
                    dto.getNombrePlaces(),
                    nouvellePrestation,
                    id
            );
        }

        reservation.setVoyageurId(nouvelle.getVoyageurId());

        reservation.setReservationSejourId(
                nouvelle.getReservationSejourId());

        reservation.setNombrePlaces(
                nouvelle.getNombrePlaces());

        reservation.setDateReservation(
                nouvelle.getDateReservation());

        reservation.setStatut(nouvelle.getStatut());

        // Gestion de la relation bidirectionnelle
        if (!Objects.equals(
                anciennePrestation.getId(),
                nouvellePrestation.getId())) {

            anciennePrestation.getReservations()
                    .remove(reservation);

            nouvellePrestation.getReservations()
                    .add(reservation);

            reservation.setPrestation(nouvellePrestation);
        }

        return reservationMapper.toDTO(
                reservationRepository.save(reservation));
    }

    // =====================================================
    // Supprimer definitivement une reservation
    // =====================================================

    public void supprimerReservation(Long id) {

        verifierAdmin();

        ReservationPrestation reservation =
                getReservationForUpdate(id);

        Prestation prestation =
                getPrestationForUpdate(
                        reservation.getPrestation().getId());

        prestation.getReservations().remove(reservation);

        reservationRepository.delete(reservation);
    }

    // =====================================================
    // Recuperer une reservation sans verrouillage
    // =====================================================

    private ReservationPrestation getReservation(Long id) {

        if (id == null || id <= 0) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Identifiant de reservation invalide");
        }

        return reservationRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Reservation", id));
    }

    // =====================================================
    // Recuperer une reservation avec verrouillage
    // =====================================================

    private ReservationPrestation getReservationForUpdate(
            Long id) {

        if (id == null || id <= 0) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Identifiant de reservation invalide");
        }

        return reservationRepository.findByIdForUpdate(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Reservation", id));
    }

    // =====================================================
    // Recuperer une prestation avec verrouillage
    // =====================================================

    private Prestation getPrestationForUpdate(Long id) {

        if (id == null || id <= 0) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Identifiant de prestation invalide");
        }

        return prestationRepository.findByIdForUpdate(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Prestation", id));
    }

    // =====================================================
    // Verification locale des donnees
    // =====================================================

    private void verifierDonnees(ReservationPrestationDTO dto) {

        if (dto.getVoyageurId() == null
                || dto.getVoyageurId().isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Identifiant de voyageur invalide");
        }

        if (dto.getReservationSejourId() == null
                || dto.getReservationSejourId() <= 0) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Identifiant de sejour invalide");
        }

        if (dto.getPrestationId() == null
                || dto.getPrestationId() <= 0) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Identifiant de prestation invalide");
        }

        if (dto.getNombrePlaces() == null
                || dto.getNombrePlaces() <= 0) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Le nombre de places doit etre positif");
        }

        if (dto.getDateReservation() == null) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "La date de reservation est obligatoire");
        }

        if (dto.getStatut() == null
                || dto.getStatut().isBlank()) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Le statut est obligatoire");
        }

        try {

            StatutReservation.valueOf(dto.getStatut());

        } catch (IllegalArgumentException e) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Statut de reservation invalide");
        }
    }

    // =====================================================
    // Communication synchrone MS3 vers MS2
    // =====================================================

    private ReservationResponse recupererSejour(Long sejourId) {

        try {

            ReservationResponse sejour =
                    reservationClient.findById(sejourId);

            if (sejour == null
                    || !sejourId.equals(sejour.identifiant())
                    || sejour.identifiantVoyageur() == null
                    || sejour.identifiantHebergement() == null
                    || sejour.dateArrivee() == null
                    || sejour.dateDepart() == null
                    || sejour.statut() == null
                    || sejour.dateDepart().isBefore(
                    sejour.dateArrivee())) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_GATEWAY,
                        "Reponse invalide du microservice reservation");
            }

            return sejour;

        } catch (FeignException.NotFound e) {

            throw new ResourceNotFoundException(
                    "Reservation de sejour", sejourId);

        } catch (DecodeException e) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Reponse du microservice reservation illisible",
                    e);

        } catch (RetryableException e) {

            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Microservice reservation indisponible",
                    e);

        } catch (FeignException e) {

            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Impossible de verifier le sejour",
                    e);
        }
    }

    // =====================================================
    // Verification des regles metier du sejour
    // =====================================================

    private void verifierSejour(
            ReservationPrestationDTO dto,
            Prestation prestation) {

        ReservationResponse sejour =
                recupererSejour(dto.getReservationSejourId());

        // R1 : Le séjour doit être confirmé
        if (!"CONFIRMEE".equals(sejour.statut())) {

            throw new ConflictException(
                    "La reservation de sejour doit etre confirmee");
        }

        // R2 : Même voyageur
        if (!Objects.equals(
                dto.getVoyageurId(),
                sejour.identifiantVoyageur())) {

            throw new ConflictException(
                    "Le voyageur ne correspond pas au sejour");
        }

        // R3 : Même hébergement
        if (!Objects.equals(
                prestation.getHebergementId(),
                sejour.identifiantHebergement())) {

            throw new ConflictException(
                    "La prestation ne correspond pas "
                            + "a l'hebergement du sejour");
        }

        // R4 : Date comprise dans la période du séjour
        if (prestation.getDate() == null) {

            throw new ConflictException(
                    "La prestation ne possede pas de date valide");
        }

        LocalDate datePrestation =
                prestation.getDate().toLocalDate();

        if (datePrestation.isBefore(sejour.dateArrivee())
                || datePrestation.isAfter(sejour.dateDepart())) {

            throw new ConflictException(
                    "La date de la prestation doit etre "
                            + "comprise dans la periode du sejour");
        }
    }

    // =====================================================
    // Verification des doublons
    // =====================================================

    private void verifierDoublon(
            ReservationPrestationDTO dto,
            Long reservationId) {

        boolean existe;

        if (reservationId == null) {

            existe = reservationRepository
                    .existsByReservationSejourIdAndPrestation_IdAndStatutNot(
                            dto.getReservationSejourId(),
                            dto.getPrestationId(),
                            StatutReservation.ANNULEE
                    );

        } else {

            existe = reservationRepository
                    .existsByReservationSejourIdAndPrestation_IdAndStatutNotAndIdNot(
                            dto.getReservationSejourId(),
                            dto.getPrestationId(),
                            StatutReservation.ANNULEE,
                            reservationId
                    );
        }

        if (existe) {

            throw new ConflictException(
                    "Une reservation active existe deja "
                            + "pour ce sejour et cette prestation");
        }
    }

    // =====================================================
    // Verification de la capacite cumulee
    // =====================================================

    private void verifierCapacite(
            Integer nombrePlaces,
            Prestation prestation,
            Long reservationId) {

        if (prestation.getCapaciteMax() == null
                || prestation.getCapaciteMax() <= 0) {

            throw new ConflictException(
                    "La capacite maximale de la prestation est invalide");
        }

        Long placesReservees;

        if (reservationId == null) {

            placesReservees =
                    reservationRepository.sumPlacesReservees(
                            prestation.getId(),
                            StatutReservation.ANNULEE);

        } else {

            placesReservees =
                    reservationRepository.sumPlacesReserveesSansReservation(
                            prestation.getId(),
                            StatutReservation.ANNULEE,
                            reservationId);
        }

        if (placesReservees == null) {
            placesReservees = 0L;
        }

        long placesDisponibles =
                prestation.getCapaciteMax() - placesReservees;

        if (nombrePlaces > placesDisponibles) {

            throw new ConflictException(
                    "Capacite insuffisante. Places disponibles : "
                            + Math.max(0, placesDisponibles));
        }
    }

    // =====================================================
    // Composition des donnees MS3 et MS2
    // =====================================================

    @Transactional(readOnly = true)
    public ReservationPrestationDetailResponse afficherDetail(
            Long id) {

        ReservationPrestation reservation = getReservation(id);

        verifierAccesReservation(reservation);

        ReservationResponse sejour =
                recupererSejour(reservation.getReservationSejourId());

        return new ReservationPrestationDetailResponse(
                reservationMapper.toDTO(reservation),
                prestationMapper.toDTO(reservation.getPrestation()),
                sejour
        );
    }

    // =====================================================
    // Filtrer les reservations par voyageur
    // =====================================================

    @Transactional(readOnly = true)
    public List<ReservationPrestationDTO> afficherParVoyageur(
            String voyageurId) {

        if (voyageurId == null || voyageurId.isBlank()) {

            throw new IllegalArgumentException(
                    "Identifiant de voyageur invalide");
        }

        if (!estAdmin()) {
            verifierVoyageur(voyageurId);
        }

        return reservationRepository
                .findByVoyageurId(voyageurId)
                .stream()
                .map(reservationMapper::toDTO)
                .toList();
    }

    // =====================================================
    // Filtrer les reservations par sejour
    // =====================================================

    @Transactional(readOnly = true)
    public List<ReservationPrestationDTO> afficherParSejour(
            Long sejourId) {

        if (sejourId == null || sejourId <= 0) {

            throw new IllegalArgumentException(
                    "Identifiant de sejour invalide");
        }

        if (!estAdmin()) {

            ReservationResponse sejour =
                    recupererSejour(sejourId);

            verifierVoyageur(sejour.identifiantVoyageur());
        }

        return reservationRepository
                .findByReservationSejourId(sejourId)
                .stream()
                .map(reservationMapper::toDTO)
                .toList();
    }

    // =====================================================
    // SECURITE KEYCLOAK - Verification du role ADMIN
    // =====================================================

    private boolean estAdmin() {

        Authentication authentication =
                SecurityContextHolder.getContext()
                        .getAuthentication();

        return authentication instanceof JwtAuthenticationToken
                && authentication.getAuthorities()
                .stream()
                .anyMatch(authority ->
                        "ROLE_ADMIN".equals(
                                authority.getAuthority()));
    }

    private void verifierAdmin() {

        if (!estAdmin()) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Acces reserve aux administrateurs");
        }
    }

    // =====================================================
    // SECURITE KEYCLOAK - Verification du voyageur
    // =====================================================

    private void verifierVoyageur(String voyageurId) {

        Authentication authentication =
                SecurityContextHolder.getContext()
                        .getAuthentication();

        if (!(authentication instanceof JwtAuthenticationToken jwt)
                || authentication.getAuthorities()
                .stream()
                .noneMatch(authority ->
                        "ROLE_VOYAGEUR".equals(
                                authority.getAuthority()))) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Acces reserve aux voyageurs");
        }

        String username =
                jwt.getToken()
                        .getClaimAsString("preferred_username");

        if (username == null
                || voyageurId == null
                || !username.equalsIgnoreCase(voyageurId)) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Cette reservation ne vous appartient pas");
        }
    }

    // =====================================================
    // SECURITE KEYCLOAK - Propriete de la reservation
    // =====================================================

    private void verifierAccesReservation(
            ReservationPrestation reservation) {

        if (!estAdmin()) {

            verifierVoyageur(reservation.getVoyageurId());
        }
    }

    // =====================================================
    // Annulation manuelle par le voyageur ou ADMIN
    // =====================================================

    public ReservationPrestationDTO annulerReservation(
            Long id) {

        ReservationPrestation reservation =
                getReservationForUpdate(id);

        verifierAccesReservation(reservation);

        // Annulation idempotente
        if (reservation.getStatut()
                == StatutReservation.ANNULEE) {

            return reservationMapper.toDTO(reservation);
        }

        Prestation prestation =
                getPrestationForUpdate(
                        reservation.getPrestation().getId());

        if (reservation.getStatut()
                != StatutReservation.CONFIRMEE
                || prestation.getDate() == null
                || !prestation.getDate()
                .isAfter(LocalDateTime.now())) {

            throw new ConflictException(
                    "Seule une reservation confirmee "
                            + "pour une prestation future "
                            + "peut etre annulee");
        }

        reservation.setStatut(StatutReservation.ANNULEE);

        return reservationMapper.toDTO(
                reservationRepository.save(reservation));
    }

    // =====================================================
    // RABBITMQ - Annulation automatique des reservations
    // =====================================================

    @Transactional
    public int annulerReservationsParSejour(
            ReservationAnnuleeEvent event) {

        // Aucun JWT requis pour le consommateur RabbitMQ

        List<ReservationPrestation> reservations =
                reservationRepository.findByReservationSejourId(
                        event.reservationSejourId());

        int compteur = 0;

        for (ReservationPrestation reservation : reservations) {

            if (reservation.getStatut()
                    != StatutReservation.CONFIRMEE) {

                continue;
            }

            if (!Objects.equals(
                    reservation.getVoyageurId(),
                    event.voyageurId())) {

                continue;
            }

            if (!Objects.equals(
                    reservation.getPrestation().getHebergementId(),
                    event.hebergementId())) {

                continue;
            }

            if (reservation.getPrestation().getDate() == null
                    || !reservation.getPrestation().getDate()
                    .isAfter(LocalDateTime.now())) {

                continue;
            }

            reservation.setStatut(StatutReservation.ANNULEE);

            reservationRepository.save(reservation);

            compteur++;
        }

        return compteur;
    }

    // =====================================================
    // Annulation automatique suite a suppression de maison (MS1 -> MS3)
    // =====================================================

    @Transactional
    public int annulerReservationsParHebergement(HebergementSupprimeEvent event) {

        // Aucun JWT requis pour le consommateur RabbitMQ
        List<ReservationPrestation> reservations =
                reservationRepository.findByPrestation_HebergementId(event.maisonId());

        int compteur = 0;

        for (ReservationPrestation reservation : reservations) {

            if (reservation.getStatut() != StatutReservation.CONFIRMEE) {
                continue;
            }

            reservation.setStatut(StatutReservation.ANNULEE);
            reservationRepository.save(reservation);
            compteur++;
        }

        return compteur;
    }
}