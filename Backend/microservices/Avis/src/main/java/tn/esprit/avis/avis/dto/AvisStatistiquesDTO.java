package tn.esprit.avis.avis.dto;

import lombok.Builder;
import lombok.Data;

import java.util.Map;

@Data
@Builder
public class AvisStatistiquesDTO {
    private Long produitId;
    private long nombreAvis;
    private double moyenne;
    private Map<Integer, Long> repartitionNotes;
}
