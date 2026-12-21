package tn.esprit.prestations.consumer;

import lombok.AllArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;

import tn.esprit.prestations.config.RabbitMQConfig;
import tn.esprit.prestations.event.ReservationAnnuleeEvent;
import tn.esprit.prestations.service.ReservationPrestationService;

@Slf4j
@Component
@AllArgsConstructor
public class ReservationConsumer {

    private final ReservationPrestationService reservationService;

    @RabbitListener(queues = RabbitMQConfig.QUEUE)
    public void recevoirAnnulation(
            ReservationAnnuleeEvent event) {

        log.info("Evenement RabbitMQ recu : {}", event);

        if (event == null
                || event.eventId() == null
                || event.reservationSejourId() == null
                || event.reservationSejourId() <= 0
                || event.hebergementId() == null
                || event.hebergementId() <= 0
                || event.voyageurId() == null
                || event.voyageurId().isBlank()
                || !"SEJOUR_ANNULE".equals(event.eventType())) {

            throw new IllegalArgumentException(
                    "Evenement d'annulation invalide");
        }

        int nombreAnnulations =
                reservationService.annulerReservationsParSejour(
                        event);

        log.info(
                "Sejour {} : {} reservation(s) de prestation annulee(s)",
                event.reservationSejourId(),
                nombreAnnulations);
    }
}