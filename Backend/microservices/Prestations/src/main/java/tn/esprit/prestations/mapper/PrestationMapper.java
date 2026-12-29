package tn.esprit.prestations.mapper;

import java.util.List;
import java.util.HashSet;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import tn.esprit.prestations.dto.InfosPrestation;
import tn.esprit.prestations.dto.PrestationDTO;
import tn.esprit.prestations.entity.*;
import tn.esprit.prestations.service.ReglesPrestation;

@Component
@RequiredArgsConstructor
public class PrestationMapper {
    private final ReglesPrestation regles;

    public InfosPrestation infos(Prestation p) {
        return new InfosPrestation(p.getDureeMinutes(), p.getRendezVous(), p.getInclus(), p.getAPrevoir(),
                p.getPhotosUrls() == null ? List.of() : p.getPhotosUrls().lines().toList());
    }

    public void appliquerInfos(Prestation p, InfosPrestation infos) {
        if (infos == null) return;
        var contenu = infos.normaliser();
        p.setDureeMinutes(contenu.dureeMinutes());
        p.setRendezVous(contenu.rendezVous());
        p.setInclus(contenu.inclus());
        p.setAPrevoir(contenu.aPrevoir());
        p.setPhotosUrls(contenu.photos().isEmpty() ? null : String.join("\n", contenu.photos()));
    }

    public PrestationDTO toDTO(Prestation p) {
        var dto = new PrestationDTO();
        dto.setId(p.getId());
        dto.setInfos(infos(p));
        dto.setEnvironnement(p.getEnvironnement());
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
        dto.setDelaiAnnulationMinutes(regles.annulation(p));
        dto.setDelaiAnnulationMois(p.getDelaiAnnulationMois());
        dto.setDelaiModificationMinutes(regles.modification(p));
        dto.setMaxInvites(p.getMaxInvites());
        return dto;
    }

    public Prestation toEntity(PrestationDTO dto) {
        var p = new Prestation();
        appliquerInfos(p, dto.getInfos());
        if (dto.getEnvironnement()!=null && !List.of("INTERIEUR","EXTERIEUR","MIXTE").contains(dto.getEnvironnement()))
            throw new IllegalArgumentException("Environnement inconnu.");
        p.setEnvironnement(dto.getEnvironnement());
        p.setTitre(dto.getTitre().strip());
        p.setMaxInvites(dto.getMaxInvites());
        p.setDelaiAnnulationMinutes(dto.getDelaiAnnulationMinutes());
        p.setDelaiAnnulationMois(dto.getDelaiAnnulationMois());
        p.setDelaiModificationMinutes(dto.getDelaiModificationMinutes());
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
