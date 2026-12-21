package tn.esprit.prestations.dto;

public record PrestationDetailResponse(

        PrestationDTO prestation,
        MaisonResponse hebergement

) {
}