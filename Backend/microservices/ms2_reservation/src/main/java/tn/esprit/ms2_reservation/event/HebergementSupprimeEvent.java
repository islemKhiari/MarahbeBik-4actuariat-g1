package tn.esprit.ms2_reservation.event;

public record HebergementSupprimeEvent(
        String eventId,
        String eventType,
        Long maisonId,
        Long chambreId
) {
}
