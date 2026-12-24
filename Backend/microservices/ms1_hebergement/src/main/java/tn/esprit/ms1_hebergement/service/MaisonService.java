package tn.esprit.ms1_hebergement.service;

import feign.FeignException;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import tn.esprit.ms1_hebergement.client.ReservationClient;
import tn.esprit.ms1_hebergement.dto.MaisonRequest;
import tn.esprit.ms1_hebergement.dto.MaisonResponse;
import tn.esprit.ms1_hebergement.entity.MaisonHote;
import tn.esprit.ms1_hebergement.event.HebergementSupprimeEvent;
import tn.esprit.ms1_hebergement.exception.RessourceIntrouvableException;
import tn.esprit.ms1_hebergement.mapper.Mapper;
import tn.esprit.ms1_hebergement.repository.MaisonRepository;

import java.math.BigDecimal;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class MaisonService {

    private final MaisonRepository maisonRepository;
    private final ReservationClient reservationClient;
    private final ApplicationEventPublisher eventPublisher;

    // READ : toutes les maisons, ou recherche avec filtres optionnels
    @Transactional(readOnly = true)
    public List<MaisonResponse> lister(String ville, Integer capacite, BigDecimal budgetMax) {
        List<MaisonHote> maisons;
        if (ville == null && capacite == null && budgetMax == null) {
            maisons = maisonRepository.findAll();
        } else {
            maisons = maisonRepository.rechercher(ville, capacite, budgetMax);
        }
        return maisons.stream().map(Mapper::toMaisonResponse).toList();
    }

    // READ : détail d'une maison
    @Transactional(readOnly = true)
    public MaisonResponse trouver(Long id) {
        return Mapper.toMaisonResponse(chercher(id));
    }

    // READ : les maisons d'un propriétaire
    @Transactional(readOnly = true)
    public List<MaisonResponse> listerParProprietaire(String proprietaireId) {
        return maisonRepository.findByProprietaireId(proprietaireId).stream()
                .map(Mapper::toMaisonResponse)
                .toList();
    }

    // CREATE
    public MaisonResponse creer(MaisonRequest request) {
        MaisonHote maison = Mapper.toEntity(request);
        return Mapper.toMaisonResponse(maisonRepository.save(maison));
    }

    // UPDATE (pas de save() : JPA détecte les changements dans la transaction)
    public MaisonResponse modifier(Long id, MaisonRequest request) {
        MaisonHote maison = chercher(id);
        verifierProprietaire(maison);
        Mapper.updateEntity(maison, request);
        return Mapper.toMaisonResponse(maison);
    }

    // DELETE : vérifie d'abord les réservations actives (MS2), supprime (cascade) et publie MAISON_SUPPRIMEE après commit
    public void supprimer(Long id) {
        MaisonHote maison = chercher(id);
        verifierProprietaire(maison);
        Long maisonId = maison.getId();
        verifierAucuneReservationActiveMaison(maisonId);
        maisonRepository.delete(maison);

        eventPublisher.publishEvent(HebergementSupprimeEvent.maison(maisonId));
    }

    // Utilisé aussi par ChambreService
    public MaisonHote chercher(Long id) {
        return maisonRepository.findById(id)
                .orElseThrow(() -> new RessourceIntrouvableException("Maison introuvable : " + id));
    }

    // Utilisé aussi par ChambreService : ADMIN peut tout gérer, HOTE uniquement ses propres maisons
    public void verifierProprietaire(MaisonHote maison) {
        if (estAdmin()) {
            return;
        }

        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (!(authentication instanceof JwtAuthenticationToken jwt)
                || authentication.getAuthorities().stream()
                .noneMatch(authority -> "ROLE_HOTE".equals(authority.getAuthority()))) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Accès réservé aux hôtes");
        }

        String username = jwt.getToken().getClaimAsString("preferred_username");
        if (username == null
                || maison.getProprietaireId() == null
                || !username.equalsIgnoreCase(maison.getProprietaireId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Cet hébergement ne vous appartient pas");
        }
    }

    // Communication synchrone MS1 -> MS2 : interdit la suppression s'il reste des réservations actives
    public void verifierAucuneReservationActiveMaison(Long maisonId) {
        try {
            if (reservationClient.aReservationsActivesPourMaison(maisonId)) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Impossible de supprimer la maison : elle possède des réservations actives");
            }
        } catch (FeignException e) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Microservice réservation indisponible",
                    e);
        }
    }

    // Utilisé par ChambreService : interdit la suppression d'une chambre ayant des réservations actives
    public void verifierAucuneReservationActiveChambre(Long chambreId) {
        try {
            if (reservationClient.aReservationsActivesPourChambre(chambreId)) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Impossible de supprimer la chambre : elle possède des réservations actives");
            }
        } catch (FeignException e) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Microservice réservation indisponible",
                    e);
        }
    }

    private boolean estAdmin() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        return authentication instanceof JwtAuthenticationToken
                && authentication.getAuthorities().stream()
                .anyMatch(authority -> "ROLE_ADMIN".equals(authority.getAuthority()));
    }
}