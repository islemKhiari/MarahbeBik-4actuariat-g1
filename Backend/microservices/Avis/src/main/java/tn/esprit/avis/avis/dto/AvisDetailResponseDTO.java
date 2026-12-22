package tn.esprit.avis.avis.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AvisDetailResponseDTO {
    private AvisResponseDTO avis;
    private MaisonResponseDTO maison;
}