package tn.esprit.ms1_hebergement.producer;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.core.MessageDeliveryMode;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;
import tn.esprit.ms1_hebergement.config.RabbitMQConfig;
import tn.esprit.ms1_hebergement.event.HebergementSupprimeEvent;

@Slf4j
@Component
@RequiredArgsConstructor
public class HebergementProducer {

    private final RabbitTemplate rabbitTemplate;

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onHebergementSupprime(HebergementSupprimeEvent event) {
        String routingKey = (event.chambreId() == null)
                ? RabbitMQConfig.RK_MAISON_SUPPRIMEE
                : RabbitMQConfig.RK_CHAMBRE_SUPPRIMEE;

        try {
            rabbitTemplate.convertAndSend(RabbitMQConfig.EXCHANGE, routingKey, event, message -> {
                message.getMessageProperties().setDeliveryMode(MessageDeliveryMode.PERSISTENT);
                return message;
            });
            log.info("Événement publié sur [{}] avec routingKey [{}] : {}",
                    RabbitMQConfig.EXCHANGE, routingKey, event);
        } catch (Exception e) {
            log.error("Échec de publication RabbitMQ pour routingKey [{}] : {}",
                    routingKey, e.getMessage(), e);
        }
    }
}