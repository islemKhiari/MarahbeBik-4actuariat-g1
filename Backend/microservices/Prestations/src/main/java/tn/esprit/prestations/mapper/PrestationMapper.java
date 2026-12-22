package tn.esprit.prestations.mapper;

import java.util.List;
import java.util.HashSet;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import tn.esprit.prestations.dto.PrestationDTO;
import tn.esprit.prestations.entity.*;
import tn.esprit.prestations.service.ReglesPrestation;

@Component
@RequiredArgsConstructor
public class PrestationMapper {
    private final ReglesPrestation regles;

    public PrestationDTO toDTO(Prestation p) {
        var dto = new PrestationDTO();
        dto.setId(p.getId());
        dto.setTitre(p.getTitre());
        dto.setDescription(p.getDescription());
        dto.setPrix(p.getPrix());
        dto.setDate(p.getDate());
        dto.setCapaciteMax(p.getCapaciteMax());
        dto.setHebergementId(p.getHebergementId());
        dto.setCategorie(p.getCategorie() == null ? null : p.getCategorie().name());
        dto.setActive(regles.active(p));
        dto.setAutresHoraires(p.getAutresHoraires().stream().sorted().toList());
        dto.setCreneaux(p.horaires().stream().map(d -> regles.creneau(p, d, List.of(), null)).toList());
        dto.setDelaiAnnulationMinutes(regles.delaiMinutes());
        return dto;
    }

    public Prestation toEntity(PrestationDTO dto) {
        var p = new Prestation();
        p.setTitre(dto.getTitre().strip());
        p.setDescription(dto.getDescription());
        p.setPrix(dto.getPrix());
        p.setDate(dto.getDate());
        p.setCapaciteMax(dto.getCapaciteMax());
        p.setHebergementId(dto.getHebergementId());
        p.setCategorie(CategoriePrestation.valueOf(dto.getCategorie()));
        p.setActive(!Boolean.FALSE.equals(dto.getActive()));
        if (dto.getAutresHoraires() != null) p.setAutresHoraires(new HashSet<>(dto.getAutresHoraires()));
        return p;
    }
}
