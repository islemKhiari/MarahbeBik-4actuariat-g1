package tn.esprit.prestations.event;

public record ReservationAnnuleeEvent(
        String eventId,
        String eventType,
        Long reservationSejourId,
        Long hebergementId,
        String voyageurId
) {
}