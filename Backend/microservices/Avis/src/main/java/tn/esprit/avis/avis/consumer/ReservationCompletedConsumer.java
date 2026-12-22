package tn.esprit.avis.avis.consumer;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Service;
import tn.esprit.avis.avis.dto.ReservationCompletedEventDTO;
import tn.esprit.avis.avis.entity.ReservationEligible;
import tn.esprit.avis.avis.repository.ReservationEligibleRepository;

@Service
@RequiredArgsConstructor
@Slf4j
public class ReservationCompletedConsumer {

    private final ReservationEligibleRepository reservationEligibleRepository;

    @RabbitListener(queues = "${rabbitmq.queue.reservation.completed}")
    public void handleReservationCompleted(ReservationCompletedEventDTO event) {
        log.info("Reception de ReservationCompleted pour reservationId={}", event.getReservationId());

        if (event.getReservationId() == null) {
            log.warn("Evenement ignore : reservationId est null");
            return;
        }

        if (reservationEligibleRepository.existsById(event.getReservationId())) {
            log.info("ReservationEligible deja presente pour reservationId={}, ignore.", event.getReservationId());
            return;
        }

        ReservationEligible eligible = ReservationEligible.builder()
                .reservationId(event.getReservationId())
                .voyageurId(event.getVoyageurId())
                .maisonId(event.getMaisonId())
                .dateFinSejour(event.getDateFinSejour())
                .build();

        reservationEligibleRepository.save(eligible);
        log.info("ReservationEligible enregistree avec succes pour reservationId={}", event.getReservationId());
    }
}