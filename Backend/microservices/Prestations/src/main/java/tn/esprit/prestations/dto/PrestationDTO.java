package tn.esprit.prestations.dto;

import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
public class PrestationDTO {

    private Long id;
    private String titre;
    private String description;
    private InfosPrestation infos;
    private BigDecimal prix;
    private LocalDateTime date;
    private Integer capaciteMax;
    private Long hebergementId;
    private String categorie;

    private Boolean active;
    private Boolean ouverteParHote;
    private String motifSuspension;
    private String environnement;
    private List<LocalDateTime> alertesMeteo;
    private List<LocalDateTime> autresHoraires;
    private List<CreneauDTO> creneaux;
    private Integer maxInvites;
    private Long delaiModificationMinutes;
    private Long delaiAnnulationMinutes;
    private Integer delaiAnnulationMois;
}
