package tn.esprit.prestations.service;

import tn.esprit.prestations.dto.PrestationDTO;
import tn.esprit.prestations.dto.MaisonResponse;
import tn.esprit.prestations.dto.PrestationDetailResponse;
import tn.esprit.prestations.entity.Prestation;
import tn.esprit.prestations.entity.StatutReservation;
import tn.esprit.prestations.exception.ConflictException;
import tn.esprit.prestations.exception.ResourceNotFoundException;
import tn.esprit.prestations.feignClient.HebergementClient;
import tn.esprit.prestations.mapper.PrestationMapper;
import tn.esprit.prestations.repository.PrestationRepository;
import tn.esprit.prestations.repository.ReservationPrestationRepository;

import feign.FeignException;
import feign.RetryableException;
import feign.codec.DecodeException;

import lombok.AllArgsConstructor;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Objects;

@Service
@Transactional(isolation = Isolation.READ_COMMITTED)
@AllArgsConstructor
public class PrestationService {

    private final PrestationRepository prestationRepository;
    private final ReservationPrestationRepository reservationRepository;
    private final PrestationMapper prestationMapper;
    private final HebergementClient hebergementClient;

    // =====================================================
    // Ajouter une prestation
    // =====================================================

    public PrestationDTO ajouterPrestation(PrestationDTO dto) {

        verifierCapaciteMax(dto.getCapaciteMax());

        MaisonResponse maison =
                verifierMaison(dto.getHebergementId());

        verifierProprietaire(maison);

        Prestation prestation = prestationMapper.toEntity(dto);

        prestation.setId(null);

        return prestationMapper.toDTO(
                prestationRepository.save(prestation));
    }

    // =====================================================
    // Afficher toutes les prestations
    // =====================================================

    @Transactional(readOnly = true)
    public List<PrestationDTO> afficherPrestations() {

        return prestationRepository.findAll()
                .stream()
                .map(prestationMapper::toDTO)
                .toList();
    }

    // =====================================================
    // Afficher une prestation par ID
    // =====================================================

    @Transactional(readOnly = true)
    public PrestationDTO afficherPrestationParId(Long id) {

        return prestationMapper.toDTO(getPrestation(id));
    }

    // =====================================================
    // Modifier une prestation avec verrouillage
    // =====================================================

    public PrestationDTO modifierPrestation(
            Long id, PrestationDTO dto) {

        verifierCapaciteMax(dto.getCapaciteMax());

        Prestation prestation = getPrestationForUpdate(id);

        // Vérifier le propriétaire de la prestation actuelle
        verifierProprietaire(
                verifierMaison(prestation.getHebergementId()));

        Long placesReservees =
                reservationRepository.sumPlacesReservees(
                        id,
                        StatutReservation.ANNULEE
                );

        if (placesReservees == null) {
            placesReservees = 0L;
        }

        if (dto.getCapaciteMax() < placesReservees) {

            throw new ConflictException(
                    "Impossible de reduire la capacite. "
                            + "Nombre de places deja reservees : "
                            + placesReservees);
        }

        // Protéger les réservations confirmées
        if (placesReservees > 0) {

            if (!Objects.equals(
                    prestation.getHebergementId(),
                    dto.getHebergementId())) {

                throw new ConflictException(
                        "Impossible de modifier l'hebergement "
                                + "d'une prestation ayant des "
                                + "reservations confirmees");
            }

            if (!Objects.equals(
                    prestation.getDate(),
                    dto.getDate())) {

                throw new ConflictException(
                        "Impossible de modifier la date "
                                + "d'une prestation ayant des "
                                + "reservations confirmees");
            }
        }

        // Vérifier également le nouvel hébergement
        if (!Objects.equals(
                prestation.getHebergementId(),
                dto.getHebergementId())) {

            verifierProprietaire(
                    verifierMaison(dto.getHebergementId()));
        }

        Prestation nouvelle = prestationMapper.toEntity(dto);

        prestation.setTitre(nouvelle.getTitre());
        prestation.setDescription(nouvelle.getDescription());
        prestation.setPrix(nouvelle.getPrix());
        prestation.setDate(nouvelle.getDate());
        prestation.setCapaciteMax(nouvelle.getCapaciteMax());
        prestation.setHebergementId(nouvelle.getHebergementId());
        prestation.setCategorie(nouvelle.getCategorie());

        return prestationMapper.toDTO(
                prestationRepository.save(prestation));
    }

    // =====================================================
    // Supprimer une prestation avec verrouillage
    // =====================================================

    public void supprimerPrestation(Long id) {

        Prestation prestation = getPrestationForUpdate(id);

        // ADMIN peut modérer toutes les prestations
        // HOTE doit être propriétaire
        if (!estAdmin()) {

            verifierProprietaire(
                    verifierMaison(prestation.getHebergementId()));
        }

        if (reservationRepository.existsByPrestation_Id(id)) {

            throw new ConflictException(
                    "Impossible de supprimer une prestation "
                            + "ayant des reservations");
        }

        prestationRepository.delete(prestation);
    }

    // =====================================================
    // Recuperer une prestation sans verrouillage
    // =====================================================

    private Prestation getPrestation(Long id) {

        if (id == null || id <= 0) {

            throw new IllegalArgumentException(
                    "Identifiant de prestation invalide");
        }

        return prestationRepository.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Prestation", id));
    }

    // =====================================================
    // Recuperer une prestation avec verrouillage
    // =====================================================

    private Prestation getPrestationForUpdate(Long id) {

        if (id == null || id <= 0) {

            throw new IllegalArgumentException(
                    "Identifiant de prestation invalide");
        }

        return prestationRepository.findByIdForUpdate(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Prestation", id));
    }

    // =====================================================
    // Verifier la capacite maximale
    // =====================================================

    private void verifierCapaciteMax(Integer capaciteMax) {

        if (capaciteMax == null || capaciteMax <= 0) {

            throw new IllegalArgumentException(
                    "La capacite maximale doit etre positive");
        }
    }

    // =====================================================
    // Communication synchrone MS3 vers MS1
    // =====================================================

    private MaisonResponse verifierMaison(Long hebergementId) {

        if (hebergementId == null || hebergementId <= 0) {

            throw new IllegalArgumentException(
                    "Identifiant de maison invalide");
        }

        try {

            MaisonResponse maison =
                    hebergementClient.findById(hebergementId);

            if (maison == null
                    || !hebergementId.equals(maison.id())) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_GATEWAY,
                        "Reponse invalide du microservice hebergement");
            }

            return maison;

        } catch (FeignException.NotFound e) {

            throw new ResourceNotFoundException(
                    "Maison", hebergementId);

        } catch (DecodeException e) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "Reponse du microservice hebergement illisible",
                    e);

        } catch (RetryableException e) {

            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Microservice hebergement indisponible",
                    e);

        } catch (FeignException e) {

            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Impossible de verifier la maison",
                    e);
        }
    }

    // =====================================================
    // Composition des données MS3 et MS1
    // =====================================================

    @Transactional(readOnly = true)
    public PrestationDetailResponse afficherDetail(Long id) {

        Prestation prestation = getPrestation(id);

        MaisonResponse maison =
                hebergementClient.findById(
                        prestation.getHebergementId());

        return new PrestationDetailResponse(
                prestationMapper.toDTO(prestation),
                maison
        );
    }

    // =====================================================
    // Filtrer les prestations par hébergement
    // =====================================================

    @Transactional(readOnly = true)
    public List<PrestationDTO> afficherParHebergement(
            Long hebergementId) {

        if (hebergementId == null || hebergementId <= 0) {

            throw new IllegalArgumentException(
                    "Identifiant de maison invalide");
        }

        return prestationRepository
                .findByHebergementId(hebergementId)
                .stream()
                .map(prestationMapper::toDTO)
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

    // =====================================================
    // SECURITE KEYCLOAK - Verification du proprietaire
    // =====================================================

    private void verifierProprietaire(MaisonResponse maison) {

        Authentication authentication =
                SecurityContextHolder.getContext()
                        .getAuthentication();

        if (!(authentication instanceof JwtAuthenticationToken jwt)
                || authentication.getAuthorities()
                .stream()
                .noneMatch(authority ->
                        "ROLE_HOTE".equals(
                                authority.getAuthority()))) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Acces reserve aux hotes");
        }

        String username =
                jwt.getToken()
                        .getClaimAsString("preferred_username");

        if (username == null
                || maison.proprietaireId() == null
                || !username.equalsIgnoreCase(
                maison.proprietaireId())) {

            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Cet hebergement ne vous appartient pas");
        }
    }
}