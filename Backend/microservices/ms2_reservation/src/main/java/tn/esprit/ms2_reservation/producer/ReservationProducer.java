package tn.esprit.ms2_reservation.producer;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import tn.esprit.ms2_reservation.dto.ReservationCompletedEventDTO;

@Service
@RequiredArgsConstructor
@Slf4j
public class ReservationProducer {

    private final RabbitTemplate rabbitTemplate;

    @Value("${rabbitmq.exchange.reservation}")
    private String exchangeName;

    @Value("${rabbitmq.routing-key.reservation.completed}")
    private String routingKey;

    public void sendReservationCompleted(ReservationCompletedEventDTO event) {
        log.info("Publication de ReservationCompleted pour reservationId={}", event.getReservationId());
        rabbitTemplate.convertAndSend(exchangeName, routingKey, event);
    }
}