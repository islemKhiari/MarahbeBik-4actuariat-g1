package tn.esprit.prestations.dto;

public record ReservationPrestationDetailResponse(

        ReservationPrestationDTO reservation,
        PrestationDTO prestation,
        ReservationResponse sejour

) {
}