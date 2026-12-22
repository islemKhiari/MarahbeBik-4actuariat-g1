
package tn.esprit.ms2_reservation.config;

import org.springframework.amqp.core.*;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class RabbitMQConfig {

    public static final String EXCHANGE = "marhbabiik.events";

    public static final String QUEUE = "reservationAnnuleeQueue";
    public static final String ROUTING_KEY = "sejour.annule";

    public static final String TERMINE_QUEUE = "sejour.termine.queue";
    public static final String ROUTING_KEY_TERMINE = "sejour.termine";

    public static final String DLX = "marhbabiik.dlx";

    public static final String DLQ = "reservationAnnuleeQueue.dlq";
    public static final String DLQ_ROUTING_KEY = "sejour.annule.failed";

    public static final String TERMINE_DLQ = "sejour.termine.dlq";
    public static final String TERMINE_DLQ_ROUTING_KEY =
            "sejour.termine.failed";

    @Bean
    public TopicExchange reservationExchange() {
        return new TopicExchange(EXCHANGE, true, false);
    }

    @Bean
    public Queue reservationAnnuleeQueue() {
        return QueueBuilder.durable(QUEUE)
                .deadLetterExchange(DLX)
                .deadLetterRoutingKey(DLQ_ROUTING_KEY)
                .build();
    }

    @Bean
    public Binding reservationBinding() {
        return BindingBuilder.bind(reservationAnnuleeQueue())
                .to(reservationExchange())
                .with(ROUTING_KEY);
    }

    @Bean
    public DirectExchange deadLetterExchange() {
        return new DirectExchange(DLX, true, false);
    }

    @Bean
    public Queue deadLetterQueue() {
        return QueueBuilder.durable(DLQ).build();
    }

    @Bean
    public Binding deadLetterBinding() {
        return BindingBuilder.bind(deadLetterQueue())
                .to(deadLetterExchange())
                .with(DLQ_ROUTING_KEY);
    }

    // Queue principale : séjour terminé
    @Bean
    public Queue sejourTermineQueue() {
        return QueueBuilder.durable(TERMINE_QUEUE)
                .deadLetterExchange(DLX)
                .deadLetterRoutingKey(TERMINE_DLQ_ROUTING_KEY)
                .build();
    }

    // Dead Letter Queue : séjour terminé
    @Bean
    public Queue sejourTermineDlq() {
        return QueueBuilder.durable(TERMINE_DLQ).build();
    }

    @Bean
    public Binding sejourTermineBinding() {
        return BindingBuilder.bind(sejourTermineQueue())
                .to(reservationExchange())
                .with(ROUTING_KEY_TERMINE);
    }

    @Bean
    public Binding sejourTermineDlqBinding() {
        return BindingBuilder.bind(sejourTermineDlq())
                .to(deadLetterExchange())
                .with(TERMINE_DLQ_ROUTING_KEY);
    }
}
