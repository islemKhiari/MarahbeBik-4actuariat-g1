package tn.esprit.ms1_hebergement.event;

import java.util.UUID;

public record HebergementSupprimeEvent(
        String eventId,
        String eventType,
        Long maisonId,
        Long chambreId
) {
    public static HebergementSupprimeEvent maison(Long maisonId) {
        return new HebergementSupprimeEvent(
                UUID.randomUUID().toString(),
                "MAISON_SUPPRIMEE",
                maisonId,
                null
        );
    }

    public static HebergementSupprimeEvent chambre(Long maisonId, Long chambreId) {
        return new HebergementSupprimeEvent(
                UUID.randomUUID().toString(),
                "CHAMBRE_SUPPRIMEE",
                maisonId,
                chambreId
        );
    }
}