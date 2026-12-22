package tn.esprit.ms2_reservation.producer;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import tn.esprit.ms2_reservation.event.SejourTermineEvent;
import org.springframework.amqp.core.MessageDeliveryMode;
import org.springframework.amqp.core.ReturnedMessage;
import org.springframework.amqp.rabbit.connection.CorrelationData;
import org.springframework.amqp.rabbit.core.RabbitTemplate;

import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

import tn.esprit.ms2_reservation.config.RabbitMQConfig;
import tn.esprit.ms2_reservation.event.ReservationAnnuleeEvent;

import java.util.concurrent.TimeUnit;

@Slf4j
@Component
@RequiredArgsConstructor
public class ReservationProducer {

    private final RabbitTemplate rabbitTemplate;

    @TransactionalEventListener(
            phase = TransactionPhase.AFTER_COMMIT
    )
    public void publierAnnulation(
            ReservationAnnuleeEvent event) {

        CorrelationData correlationData =
                new CorrelationData(event.eventId());

        try {

            rabbitTemplate.convertAndSend(
                    RabbitMQConfig.EXCHANGE,
                    RabbitMQConfig.ROUTING_KEY,
                    event,
                    message -> {

                        message.getMessageProperties()
                                .setDeliveryMode(
                                        MessageDeliveryMode.PERSISTENT);

                        message.getMessageProperties()
                                .setMessageId(event.eventId());

                        return message;
                    },
                    correlationData
            );

            log.info(
                    "Evenement d'annulation envoye : {}",
                    event
            );

            correlationData.getFuture()
                    .orTimeout(10, TimeUnit.SECONDS)
                    .whenComplete((confirmation, erreur) -> {

                        if (erreur != null) {

                            log.error(
                                    "Confirmation RabbitMQ non recue : {}",
                                    event.eventId(),
                                    erreur
                            );

                            return;
                        }

                        if (!confirmation.ack()) {

                            log.error(
                                    "Publication refusee : {} - {}",
                                    event.eventId(),
                                    confirmation.reason()
                            );

                            return;
                        }

                        ReturnedMessage returned =
                                correlationData.getReturned();

                        if (returned != null) {

                            log.error(
                                    "Message non route : {} - {}",
                                    event.eventId(),
                                    returned.getReplyText()
                            );

                        } else {

                            log.info(
                                    "Publication RabbitMQ confirmee : {}",
                                    event.eventId()
                            );
                        }
                    });

        } catch (Exception ex) {

            log.error(
                    "Echec de publication de l'evenement : {}",
                    event.eventId(),
                    ex
            );
        }
    }
    @TransactionalEventListener(
            phase = TransactionPhase.AFTER_COMMIT
    )
    public void publierFinSejour(SejourTermineEvent event) {

        CorrelationData correlationData =
                new CorrelationData(event.eventId());

        try {
            rabbitTemplate.convertAndSend(
                    RabbitMQConfig.EXCHANGE,
                    RabbitMQConfig.ROUTING_KEY_TERMINE,
                    event,
                    message -> {
                        message.getMessageProperties()
                                .setDeliveryMode(MessageDeliveryMode.PERSISTENT);

                        message.getMessageProperties()
                                .setMessageId(event.eventId());

                        return message;
                    },
                    correlationData
            );

            log.info("Evenement de fin de sejour envoye : {}", event);

            correlationData.getFuture()
                    .orTimeout(10, TimeUnit.SECONDS)
                    .whenComplete((confirmation, erreur) -> {

                        if (erreur != null) {
                            log.error(
                                    "Confirmation RabbitMQ non recue : {}",
                                    event.eventId(),
                                    erreur
                            );
                            return;
                        }

                        if (!confirmation.ack()) {
                            log.error(
                                    "Publication refusee : {} - {}",
                                    event.eventId(),
                                    confirmation.reason()
                            );
                            return;
                        }

                        ReturnedMessage returned =
                                correlationData.getReturned();

                        if (returned != null) {
                            log.error(
                                    "Message non route : {} - {}",
                                    event.eventId(),
                                    returned.getReplyText()
                            );
                        } else {
                            log.info(
                                    "Publication RabbitMQ confirmee : {}",
                                    event.eventId()
                            );
                        }
                    });

        } catch (Exception ex) {
            log.error(
                    "Echec de publication de fin de sejour : {}",
                    event.eventId(),
                    ex
            );
        }
    }
}