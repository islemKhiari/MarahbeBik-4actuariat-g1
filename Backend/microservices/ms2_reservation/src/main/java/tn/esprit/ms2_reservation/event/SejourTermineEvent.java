
package tn.esprit.ms2_reservation.event;

import java.time.LocalDate;

public record SejourTermineEvent(
        String eventId,
        String eventType,
        Long reservationSejourId,
        Long hebergementId,
        String voyageurId,
        LocalDate dateFinSejour
) {}
