package tn.esprit.prestations.event;

public record HebergementSupprimeEvent(
        String eventId,
        String eventType,
        Long maisonId,
        Long chambreId
) {
}
