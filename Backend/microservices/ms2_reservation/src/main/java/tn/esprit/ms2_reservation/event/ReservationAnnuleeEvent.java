package tn.esprit.ms2_reservation.event;

public record ReservationAnnuleeEvent(
        String eventId,
        String eventType,
        Long reservationSejourId,
        Long hebergementId,
        String voyageurId
) {
}