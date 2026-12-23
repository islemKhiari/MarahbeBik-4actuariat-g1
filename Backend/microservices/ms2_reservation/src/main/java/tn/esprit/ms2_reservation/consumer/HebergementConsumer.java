package tn.esprit.ms2_reservation.consumer;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;

import tn.esprit.ms2_reservation.config.RabbitMQConfig;
import tn.esprit.ms2_reservation.event.HebergementSupprimeEvent;
import tn.esprit.ms2_reservation.service.ReservationService;

@Slf4j
@Component
@RequiredArgsConstructor
public class HebergementConsumer {

    private final ReservationService reservationService;

    @RabbitListener(queues = RabbitMQConfig.HEBERGEMENT_QUEUE)
    public void recevoirSuppressionHebergement(HebergementSupprimeEvent event) {

        log.info("Evenement RabbitMQ hebergement recu : {}", event);

        if (event == null
                || event.eventId() == null
                || event.maisonId() == null
                || event.maisonId() <= 0
                || (!"MAISON_SUPPRIMEE".equals(event.eventType())
                && !"CHAMBRE_SUPPRIMEE".equals(event.eventType()))
                || ("CHAMBRE_SUPPRIMEE".equals(event.eventType())
                && (event.chambreId() == null || event.chambreId() <= 0))) {

            throw new IllegalArgumentException(
                    "Evenement de suppression hebergement invalide");
        }

        int nombreAnnulations =
                reservationService.annulerReservationsPourHebergementSupprime(event);

        log.info("{} (maison={}, chambre={}) : {} reservation(s) annulee(s)",
                event.eventType(), event.maisonId(), event.chambreId(), nombreAnnulations);
    }
}
