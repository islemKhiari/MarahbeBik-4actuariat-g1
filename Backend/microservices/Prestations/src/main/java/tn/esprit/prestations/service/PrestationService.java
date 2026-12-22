package tn.esprit.prestations.service;

import tn.esprit.prestations.dto.PrestationDTO;
import tn.esprit.prestations.entity.Prestation;
import tn.esprit.prestations.exception.ConflictException;
import tn.esprit.prestations.exception.ResourceNotFoundException;
import tn.esprit.prestations.mapper.PrestationMapper;
import tn.esprit.prestations.repository.PrestationRepository;
import tn.esprit.prestations.repository.ReservationPrestationRepository;

import lombok.AllArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.http.HttpStatus;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClientException;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
@Transactional
@AllArgsConstructor
public class PrestationService {

    private final PrestationRepository prestationRepository;
    private final ReservationPrestationRepository reservationRepository;
    private final PrestationMapper prestationMapper;

    // Ajouter une prestation
    public PrestationDTO ajouterPrestation(PrestationDTO dto) {

        // Verifier l'existence de la maison dans MS1
        verifierMaison(dto.getHebergementId());

        Prestation prestation = prestationMapper.toEntity(dto);
        prestation.setId(null);

        return prestationMapper.toDTO(
                prestationRepository.save(prestation));
    }

    // Afficher toutes les prestations
    @Transactional(readOnly = true)
    public List<PrestationDTO> afficherPrestations() {

        return prestationRepository.findAll()
                .stream()
                .map(prestationMapper::toDTO)
                .toList();
    }

    // Afficher une prestation par ID
    @Transactional(readOnly = true)
    public PrestationDTO afficherPrestationParId(Long id) {

        return prestationMapper.toDTO(getPrestation(id));
    }

    // Modifier une prestation
    public PrestationDTO modifierPrestation(
            Long id, PrestationDTO dto) {

        Prestation prestation = getPrestation(id);

        // Verifier l'existence de la maison dans MS1
        verifierMaison(dto.getHebergementId());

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

    // Supprimer une prestation
    public void supprimerPrestation(Long id) {

        Prestation prestation = getPrestation(id);

        // Empecher la suppression si des reservations existent
        if (reservationRepository.existsByPrestation_Id(id)) {

            throw new ConflictException(
                    "Impossible de supprimer une prestation "
                            + "ayant des reservations");
        }

        prestationRepository.delete(prestation);
    }

    // Recuperer une prestation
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

    // Communication inter-microservices MS3 vers MS1
    // Verification de la reference logique MaisonHote.id
    private void verifierMaison(Long hebergementId) {

        if (hebergementId == null || hebergementId <= 0) {

            throw new IllegalArgumentException(
                    "Identifiant de maison invalide");
        }

        try {

            RestClient.create()
                    .get()
                    .uri("http://localhost:8089/api/maisons/{id}",
                            hebergementId)
                    .retrieve()
                    .toBodilessEntity();

        } catch (HttpClientErrorException.NotFound e) {

            throw new ResourceNotFoundException(
                    "Maison", hebergementId);

        } catch (RestClientException e) {

            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Impossible de verifier la maison", e);
        }
    }
}