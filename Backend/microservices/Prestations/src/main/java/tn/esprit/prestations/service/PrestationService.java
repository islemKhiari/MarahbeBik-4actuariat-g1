package tn.esprit.prestations.service;

import tn.esprit.prestations.dto.PrestationDTO;
import tn.esprit.prestations.dto.MaisonResponse;
import tn.esprit.prestations.dto.PrestationDetailResponse;
import tn.esprit.prestations.entity.Prestation;
import tn.esprit.prestations.dto.OffreHote;
import tn.esprit.prestations.mapper.ReservationPrestationMapper;
import java.time.LocalDateTime;
import java.util.HashSet;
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
    private final ReglesPrestation regles;
    private final ReservationPrestationMapper reservationMapper;

    // =====================================================
    // Validation commune à la création et à la modification
    // =====================================================

    private Prestation valider(PrestationDTO dto, Prestation ancienne) {
        verifierCapaciteMax(dto.getCapaciteMax());
        if (dto.getTitre() == null || dto.getTitre().isBlank() || dto.getTitre().length() > 255
                || dto.getDescription() != null && dto.getDescription().length() > 1000
                || dto.getCategorie() == null || dto.getPrix() == null || dto.getPrix().signum() < 0
                || dto.getPrix().stripTrailingZeros().scale() > 2 || dto.getPrix().compareTo(new java.math.BigDecimal("1E17")) >= 0
                || dto.getDate() == null) {
            throw new IllegalArgumentException("Vérifiez le titre, la catégorie, les horaires et le tarif.");
        }
        if (ancienne != null && dto.getAutresHoraires() == null)
            dto.setAutresHoraires(List.copyOf(ancienne.getAutresHoraires()));
        var horaires = new HashSet<LocalDateTime>();
        horaires.add(dto.getDate());
        if (dto.getAutresHoraires() != null) {
            for (var date : dto.getAutresHoraires()) {
                if (date == null || !horaires.add(date))
                    throw new ConflictException("Chaque créneau doit avoir une date et une heure différentes.");
            }
        }
        var precedents = ancienne == null ? List.<LocalDateTime>of() : ancienne.horaires();
        for (var date : horaires) {
            if (!precedents.contains(date) && (!regles.futur(date) || date.getSecond() != 0 || date.getNano() != 0))
                throw new ConflictException("Choisissez un horaire à venir, à la minute près.");
        }
        if (ancienne != null && dto.getActive() == null) dto.setActive(regles.active(ancienne));
        return prestationMapper.toEntity(dto);
    }

    public PrestationDTO ajouterPrestation(PrestationDTO dto) {
        var prestation = valider(dto, null);
        verifierProprietaire(verifierMaison(dto.getHebergementId()));
        return prestationMapper.toDTO(prestationRepository.save(prestation));
    }

    @Transactional(readOnly = true)
    public List<PrestationDTO> afficherPrestations() {
        return catalogue(prestationRepository.findAll());
    }

    private List<PrestationDTO> catalogue(List<Prestation> offres) {
        return offres.stream().filter(regles::active)
                .filter(p -> p.getPrix() != null && p.getPrix().signum() >= 0)
                .filter(p -> p.horaires().stream().anyMatch(regles::futur))
                .map(prestationMapper::toDTO).toList();
    }

    @Transactional(readOnly = true)
    public PrestationDTO afficherPrestationParId(Long id) {
        return prestationMapper.toDTO(getPrestation(id));
    }

    @Transactional(readOnly = true)
    public List<OffreHote> tableauHote(Long maisonId) {
        verifierProprietaire(verifierMaison(maisonId));
        return prestationRepository.findByHebergementId(maisonId).stream()
                .map(p -> new OffreHote(prestationMapper.toDTO(p), p.getReservations().stream()
                        .map(reservationMapper::inscription).toList())).toList();
    }

    public PrestationDTO activer(Long id, boolean active) {
        var p = getPrestationForUpdate(id);
        verifierProprietaire(verifierMaison(p.getHebergementId()));
        if (active && (p.getPrix() == null || p.getPrix().signum() < 0 ||
                p.horaires().stream().noneMatch(regles::futur)))
            throw new ConflictException("Vérifiez le tarif et ajoutez un horaire à venir avant de publier.");
        p.setActive(active);
        return prestationMapper.toDTO(p);
    }

    public PrestationDTO modifierPrestation(Long id, PrestationDTO dto) {
        var p = getPrestationForUpdate(id);
        verifierProprietaire(verifierMaison(p.getHebergementId()));
        var nouvelle = valider(dto, p);
        if (!Objects.equals(p.getHebergementId(), dto.getHebergementId())) {
            if (!p.getReservations().isEmpty())
                throw new ConflictException("Une activité déjà réservée doit rester dans sa maison d’origine.");
            verifierProprietaire(verifierMaison(dto.getHebergementId()));
        }
        var nouveauxHoraires = new HashSet<>(nouvelle.horaires());
        for (var r : p.getReservations()) {
            if (!nouveauxHoraires.contains(r.debut()) ||
                    r.getCreneau() == null && !Objects.equals(p.getDate(), nouvelle.getDate()))
                throw new ConflictException("Conservez les horaires associés à des réservations, même annulées.");
        }
        for (var horaire : p.horaires()) {
            if (p.getCapaciteMax() != null &&
                    dto.getCapaciteMax() < regles.reservees(p, horaire, null))
                throw new ConflictException("La capacité est inférieure au nombre de places déjà réservées.");
        }
        p.setTitre(nouvelle.getTitre());
        p.setDescription(nouvelle.getDescription());
        p.setPrix(nouvelle.getPrix());
        p.setDate(nouvelle.getDate());
        p.getAutresHoraires().clear();
        p.getAutresHoraires().addAll(nouvelle.getAutresHoraires());
        p.setActive(nouvelle.getActive());
        p.setCapaciteMax(nouvelle.getCapaciteMax());
        p.setHebergementId(nouvelle.getHebergementId());
        p.setCategorie(nouvelle.getCategorie());
        return prestationMapper.toDTO(p);
    }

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
                    "Cette prestation a déjà été réservée. Vous pouvez la suspendre.");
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

        return catalogue(prestationRepository.findByHebergementId(hebergementId));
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
