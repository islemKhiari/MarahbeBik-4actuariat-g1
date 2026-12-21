package tn.esprit.prestations.service;

import tn.esprit.prestations.dto.ReservationPrestationDTO;
import tn.esprit.prestations.dto.ReservationResponse;

import tn.esprit.prestations.entity.Prestation;
import tn.esprit.prestations.entity.ReservationPrestation;
import tn.esprit.prestations.entity.StatutReservation;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Objects;
import tn.esprit.prestations.event.ReservationAnnuleeEvent;
import tn.esprit.prestations.exception.ConflictException;
import tn.esprit.prestations.exception.ResourceNotFoundException;

import tn.esprit.prestations.feignClient.ReservationClient;
import tn.esprit.prestations.mapper.ReservationPrestationMapper;

import tn.esprit.prestations.repository.PrestationRepository;
import tn.esprit.prestations.repository.ReservationPrestationRepository;

import feign.FeignException;
import feign.RetryableException;
import feign.codec.DecodeException;
import tn.esprit.prestations.dto.ReservationPrestationDetailResponse;
import tn.esprit.prestations.mapper.PrestationMapper;
import lombok.AllArgsConstructor;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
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

        ReservationPrestation reservation =
                reservationMapper.toEntity(dto);

        Prestation prestation =
                getPrestationForUpdate(dto.getPrestationId());

        // Verification du sejour dans MS2
        verifierSejour(dto, prestation);

        if (reservation.getStatut() != StatutReservation.ANNULEE) {

            verifierDoublon(dto, null);

            verifierCapacite(
                    dto.getNombrePlaces(),
                    prestation,
                    null
            );
        }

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

        return reservationRepository.findAll()
                .stream()
                .map(reservationMapper::toDTO)
                .toList();
    }

    // =====================================================
    // Afficher une reservation par ID
    // =====================================================

    @Transactional(readOnly = true)
    public ReservationPrestationDTO afficherReservationParId(Long id) {

        return reservationMapper.toDTO(getReservation(id));
    }

    // =====================================================
    // Modifier une reservation avec verrouillage
    // =====================================================

    public ReservationPrestationDTO modifierReservation(
            Long id, ReservationPrestationDTO dto) {

        verifierDonnees(dto);

        // Verrouiller la reservation
        ReservationPrestation reservation =
                getReservationForUpdate(id);

        Prestation anciennePrestation =
                reservation.getPrestation();

        Long anciennePrestationId = anciennePrestation.getId();
        Long nouvellePrestationId = dto.getPrestationId();

        Prestation nouvellePrestation;

        // Verrouiller les prestations dans un ordre stable
        // pour limiter les risques d'interblocage
        if (Objects.equals(
                anciennePrestationId, nouvellePrestationId)) {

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

        // Verification du sejour dans MS2
        verifierSejour(dto, nouvellePrestation);

        if (nouvelle.getStatut() != StatutReservation.ANNULEE) {

            // Exclure la reservation en cours de modification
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

        reservation.setNombrePlaces(nouvelle.getNombrePlaces());

        reservation.setDateReservation(
                nouvelle.getDateReservation());

        reservation.setStatut(nouvelle.getStatut());

        // Gestion de la relation bidirectionnelle
        if (!Objects.equals(
                anciennePrestation.getId(),
                nouvellePrestation.getId())) {

            anciennePrestation.getReservations().remove(reservation);

            nouvellePrestation.getReservations().add(reservation);

            reservation.setPrestation(nouvellePrestation);
        }

        return reservationMapper.toDTO(
                reservationRepository.save(reservation));
    }

    // =====================================================
    // Supprimer une reservation avec verrouillage
    // =====================================================

    public void supprimerReservation(Long id) {

        ReservationPrestation reservation =
                getReservationForUpdate(id);

        Prestation prestation = getPrestationForUpdate(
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

    private ReservationPrestation getReservationForUpdate(Long id) {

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

        // R1 : Le sejour doit etre confirme
        if (!"CONFIRMEE".equals(sejour.statut())) {

            throw new ConflictException(
                    "La reservation de sejour doit etre confirmee");
        }

        // R2 : Le voyageur doit correspondre au sejour
        if (!Objects.equals(
                dto.getVoyageurId(),
                sejour.identifiantVoyageur())) {

            throw new ConflictException(
                    "Le voyageur ne correspond pas au sejour");
        }

        // R3 : La prestation doit appartenir au meme hebergement
        if (!Objects.equals(
                prestation.getHebergementId(),
                sejour.identifiantHebergement())) {

            throw new ConflictException(
                    "La prestation ne correspond pas "
                            + "a l'hebergement du sejour");
        }

        // R4 : La prestation doit avoir lieu pendant le sejour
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
    }// Composition des donnees MS3 et MS2
    @Transactional(readOnly = true)
    public ReservationPrestationDetailResponse afficherDetail(Long id) {

        ReservationPrestation reservation = getReservation(id);

        ReservationResponse sejour =
                recupererSejour(reservation.getReservationSejourId());

        return new ReservationPrestationDetailResponse(
                reservationMapper.toDTO(reservation),
                prestationMapper.toDTO(reservation.getPrestation()),
                sejour
        );
    }

    // Filtrer les reservations par voyageur
    @Transactional(readOnly = true)
    public List<ReservationPrestationDTO> afficherParVoyageur(
            String voyageurId) {

        if (voyageurId == null || voyageurId.isBlank()) {
            throw new IllegalArgumentException(
                    "Identifiant de voyageur invalide");
        }

        return reservationRepository
                .findByVoyageurId(voyageurId)
                .stream()
                .map(reservationMapper::toDTO)
                .toList();
    }

    // Filtrer les reservations par sejour
    @Transactional(readOnly = true)
    public List<ReservationPrestationDTO> afficherParSejour(
            Long sejourId) {

        if (sejourId == null || sejourId <= 0) {
            throw new IllegalArgumentException(
                    "Identifiant de sejour invalide");
        }

        return reservationRepository
                .findByReservationSejourId(sejourId)
                .stream()
                .map(reservationMapper::toDTO)
                .toList();
    }@Transactional
    public int annulerReservationsParSejour(
            ReservationAnnuleeEvent event) {

        List<ReservationPrestation> reservations =
                reservationRepository.findByReservationSejourId(
                        event.reservationSejourId());

        int compteur = 0;

        for (ReservationPrestation reservation : reservations) {

            if (reservation.getStatut() != StatutReservation.CONFIRMEE) {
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

            if (!reservation.getPrestation().getDate()
                    .isAfter(LocalDateTime.now())) {
                continue;
            }

            reservation.setStatut(StatutReservation.ANNULEE);

            reservationRepository.save(reservation);

            compteur++;
        }

        return compteur;
    }
}