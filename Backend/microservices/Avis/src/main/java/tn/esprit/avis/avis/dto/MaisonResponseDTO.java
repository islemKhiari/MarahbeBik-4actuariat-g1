package tn.esprit.avis.avis.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class MaisonResponseDTO {
    private Long id;
    private String nom;      // ou titre selon MaisonResponse dans ms1_hebergement
    private String ville;    // ou adresse/region selon MaisonResponse
}