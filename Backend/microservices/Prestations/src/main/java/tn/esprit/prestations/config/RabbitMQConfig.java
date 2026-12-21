package tn.esprit.prestations.config;

import org.springframework.amqp.core.*;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class RabbitMQConfig {

    public static final String EXCHANGE =
            "marhbabiik.events";

    public static final String QUEUE =
            "reservationAnnuleeQueue";

    public static final String ROUTING_KEY =
            "sejour.annule";

    public static final String DLX =
            "marhbabiik.dlx";

    public static final String DLQ =
            "reservationAnnuleeQueue.dlq";

    public static final String DLQ_ROUTING_KEY =
            "sejour.annule.failed";

    // Exchange principal
    @Bean
    public TopicExchange reservationExchange() {
        return new TopicExchange(EXCHANGE, true, false);
    }

    // Queue principale
    @Bean
    public Queue reservationAnnuleeQueue() {
        return QueueBuilder.durable(QUEUE)
                .withArgument(
                        "x-dead-letter-exchange", DLX)
                .withArgument(
                        "x-dead-letter-routing-key",
                        DLQ_ROUTING_KEY)
                .build();
    }

    // Binding principal
    @Bean
    public Binding reservationBinding() {
        return BindingBuilder
                .bind(reservationAnnuleeQueue())
                .to(reservationExchange())
                .with(ROUTING_KEY);
    }

    // BONUS : Dead Letter Exchange
    @Bean
    public DirectExchange deadLetterExchange() {
        return new DirectExchange(DLX, true, false);
    }

    // BONUS : Dead Letter Queue
    @Bean
    public Queue deadLetterQueue() {
        return QueueBuilder.durable(DLQ).build();
    }

    // BONUS : Binding des messages en erreur
    @Bean
    public Binding deadLetterBinding() {
        return BindingBuilder
                .bind(deadLetterQueue())
                .to(deadLetterExchange())
                .with(DLQ_ROUTING_KEY);
    }
}