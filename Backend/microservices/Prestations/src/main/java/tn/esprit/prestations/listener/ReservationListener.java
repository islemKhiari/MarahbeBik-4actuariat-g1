package tn.esprit.prestations.listener;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;

import tn.esprit.prestations.config.RabbitMQConfig;
import tn.esprit.prestations.event.ReservationAnnuleeEvent;
import tn.esprit.prestations.service.ReservationPrestationService;

@Slf4j
@Component
@RequiredArgsConstructor
public class ReservationListener {

    private final ReservationPrestationService reservationService;

    @RabbitListener(queues = RabbitMQConfig.QUEUE)
    public void recevoirAnnulation(ReservationAnnuleeEvent event) {

        log.info("Evenement d'annulation recu depuis MS2 : {}", event);

        int nombreAnnulations =
                reservationService.annulerReservationsParSejour(event);

        log.info(
                "Nombre de reservations de prestations annulees : {}",
                nombreAnnulations
        );
    }
}