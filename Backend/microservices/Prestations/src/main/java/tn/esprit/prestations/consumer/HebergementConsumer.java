package tn.esprit.prestations.consumer;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;

import tn.esprit.prestations.config.RabbitMQConfig;
import tn.esprit.prestations.event.HebergementSupprimeEvent;
import tn.esprit.prestations.service.ReservationPrestationService;

@Slf4j
@Component
@RequiredArgsConstructor
public class HebergementConsumer {

    private final ReservationPrestationService reservationService;

    @RabbitListener(queues = RabbitMQConfig.HEBERGEMENT_QUEUE)
    public void recevoirSuppressionHebergement(HebergementSupprimeEvent event) {

        log.info("Evenement RabbitMQ hebergement recu : {}", event);

        if (event == null
                || event.eventId() == null
                || event.maisonId() == null
                || event.maisonId() <= 0
                || (!"MAISON_SUPPRIMEE".equals(event.eventType())
                && !"CHAMBRE_SUPPRIMEE".equals(event.eventType()))) {

            throw new IllegalArgumentException(
                    "Evenement de suppression hebergement invalide");
        }

        if ("CHAMBRE_SUPPRIMEE".equals(event.eventType())) {
            log.info("Chambre {} supprimee (maison {}) : aucune prestation liee directement a une chambre",
                    event.chambreId(), event.maisonId());
            return;
        }

        int nombreAnnulations =
                reservationService.annulerReservationsParHebergement(event);

        log.info("Maison {} supprimee : {} reservation(s) de prestation annulee(s)",
                event.maisonId(), nombreAnnulations);
    }
}
