package tn.esprit.avis.avis.config;

import org.springframework.amqp.core.*;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class RabbitMQConfig {

    public static final String EXCHANGE = "marhbabiik.events";
    public static final String SEJOUR_TERMINE_QUEUE = "sejour.termine.queue";
    public static final String ROUTING_KEY_TERMINE = "sejour.termine";
    public static final String DLX = "marhbabiik.dlx";
    public static final String SEJOUR_TERMINE_DLQ = "sejour.termine.dlq";
    public static final String SEJOUR_TERMINE_DLQ_ROUTING_KEY = "sejour.termine.failed";
    public static final String RESERVATION_COMPLETED_QUEUE = "reservation.completed.queue";

    @Bean
    public Queue reservationCompletedQueue() {
        return QueueBuilder.durable(RESERVATION_COMPLETED_QUEUE).build();
    }

    @Bean
    public TopicExchange reservationExchange() {
        return new TopicExchange(EXCHANGE, true, false);
    }

    @Bean
    public Queue sejourTermineQueue() {
        return QueueBuilder.durable(SEJOUR_TERMINE_QUEUE)
                .deadLetterExchange(DLX)
                .deadLetterRoutingKey(SEJOUR_TERMINE_DLQ_ROUTING_KEY)
                .build();
    }

    @Bean
    public DirectExchange deadLetterExchange() {
        return new DirectExchange(DLX, true, false);
    }

    @Bean
    public Queue sejourTermineDlq() {
        return QueueBuilder.durable(SEJOUR_TERMINE_DLQ).build();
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
                .with(SEJOUR_TERMINE_DLQ_ROUTING_KEY);
    }
}
