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
                r.debut(), montant(r), r.getStatut().name(), r.debut() != null && !regles.futur(r.debut()));
    }

    public ReservationPrestationDTO toDTO(ReservationPrestation r) {
        var dto = new ReservationPrestationDTO();
        var p = r.getPrestation();
        dto.setId(r.getId());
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
        dto.setLimiteAnnulation(regles.limite(r.debut()));
        dto.setAnnulable(r.getStatut() == StatutReservation.CONFIRMEE && regles.futur(dto.getLimiteAnnulation()));
        dto.setModifiable(regles.modifiable(r));
        dto.setTerminee(r.debut() != null && !regles.futur(r.debut()));
        dto.setMaximumPlaces(regles.restantes(p, r.debut(), r.getId()));
        return dto;
    }
}
