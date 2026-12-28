package tn.esprit.prestations.mapper;

import java.math.BigDecimal;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import tn.esprit.prestations.dto.ReservationPrestationDTO;
import tn.esprit.prestations.dto.OffreHote;
import java.util.List;
import tn.esprit.prestations.entity.*;
import tn.esprit.prestations.service.ReglesPrestation;

@Component
@RequiredArgsConstructor
public class ReservationPrestationMapper {
    private final ReglesPrestation regles;

    private BigDecimal montant(ReservationPrestation r) {
        return r.getPrixUnitaire() == null ? null : r.getPrixUnitaire().multiply(BigDecimal.valueOf(r.getNombrePlaces()));
    }

    public OffreHote.Inscription inscription(ReservationPrestation r) {
        return new OffreHote.Inscription(r.getNomVoyageur(), List.copyOf(r.getParticipants()), r.getNombrePlaces(),
                r.debut(), montant(r), r.getStatut().name(), regles.terminee(r), List.copyOf(r.getInvites()));
    }

    public ReservationPrestationDTO toDTO(ReservationPrestation r) {
        var dto = new ReservationPrestationDTO();
        var p = r.getPrestation();
        dto.setId(r.getId());
        dto.setRevision(r.revisionActuelle());
        dto.setDureeMinutes(r.getDureeMinutes());
        dto.setPhoto(p.getPhotosUrls() == null ? null : p.getPhotosUrls().lines().findFirst().orElse(null));
        dto.setRendezVous(p.getRendezVous());
        dto.setDebutUtc(regles.utc(r.debut()));
        dto.setFinUtc(regles.utc(regles.fin(r)));
        dto.setVoyageurId(r.getVoyageurId());
        dto.setNomVoyageur(r.getNomVoyageur());
        dto.setParticipants(List.copyOf(r.getParticipants()));
        dto.setTarifModification(r.getPrixUnitaire() == null ? p.getPrix() : r.getPrixUnitaire());
        dto.setReservationSejourId(r.getReservationSejourId());
        dto.setNombrePlaces(r.getNombrePlaces());
        dto.setDateReservation(r.getDateReservation());
        dto.setStatut(r.getStatut().name());
        dto.setPrestationId(p.getId());
        dto.setTitre(p.getTitre());
        dto.setHebergementId(p.getHebergementId());
        dto.setCreneau(r.debut());
        dto.setPrixUnitaire(r.getPrixUnitaire());
        dto.setPrixTotal(montant(r));
        dto.setInvites(List.copyOf(r.getInvites()));
        dto.setHistorique(List.copyOf(r.getHistorique()));
        dto.setLimiteAnnulation(regles.limiteAnnulation(r));
        dto.setLimiteModification(regles.limiteModification(r));
        dto.setMotifModification(regles.motifModification(r));
        dto.setArriveeLe(r.getArriveeLe());
        dto.setAnnulable(regles.annulable(r));
        dto.setModifiable(regles.modifiable(r));
        dto.setTerminee(regles.terminee(r));
        dto.setEnCours(r.getStatut() == StatutReservation.CONFIRMEE && r.debut() != null
                && !regles.futur(r.debut()) && !dto.isTerminee());
        dto.setMaximumPlaces(regles.restantes(p, r.debut(), r.getId()));
        return dto;
    }
}
