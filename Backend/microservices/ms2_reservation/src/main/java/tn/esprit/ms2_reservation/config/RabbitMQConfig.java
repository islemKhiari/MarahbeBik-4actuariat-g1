package tn.esprit.ms2_reservation.config;

import org.springframework.amqp.core.Binding;
import org.springframework.amqp.core.BindingBuilder;
import org.springframework.amqp.core.DirectExchange;
import org.springframework.amqp.core.Queue;
import org.springframework.amqp.core.QueueBuilder;
import org.springframework.amqp.core.TopicExchange;
import org.springframework.amqp.rabbit.connection.CachingConnectionFactory;
import org.springframework.amqp.rabbit.connection.ConnectionFactory;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Primary;

@Configuration
public class RabbitMQConfig {

    // ==========================================
    // CONFIGURATION RABBITMQ
    // ==========================================

    @Value("${spring.rabbitmq.host:localhost}")
    private String host;

    @Value("${spring.rabbitmq.port:5672}")
    private int port;

    @Value("${spring.rabbitmq.username:guest}")
    private String username;

    @Value("${spring.rabbitmq.password:guest}")
    private String password;

    @Value("${rabbitmq.exchange.reservation}")
    private String exchangeName;

    // ==========================================
    // CONSTANTES MS2 -> MS3
    // ==========================================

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

    // ==========================================
    // CONNECTION FACTORY
    // ==========================================

    @Bean
    public ConnectionFactory connectionFactory() {

        CachingConnectionFactory factory =
                new CachingConnectionFactory(host, port);

        factory.setUsername(username);
        factory.setPassword(password);

        factory.setPublisherConfirmType(
                CachingConnectionFactory.ConfirmType.CORRELATED
        );

        factory.setPublisherReturns(true);

        return factory;
    }

    // ==========================================
    // EXCHANGE MS2 -> MS4
    // ==========================================

    @Bean
    @Primary
    public TopicExchange reservationExchange() {

        return new TopicExchange(
                exchangeName, true, false
        );
    }

    // ==========================================
    // EXCHANGE MS2 -> MS3
    // ==========================================

    @Bean
    public TopicExchange annulationExchange() {

        return new TopicExchange(
                EXCHANGE, true, false
        );
    }

    // ==========================================
    // QUEUE ANNULATION
    // ==========================================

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

    // ==========================================
    // BINDING MS2 -> MS3
    // ==========================================

    @Bean
    public Binding reservationBinding() {

        return BindingBuilder
                .bind(reservationAnnuleeQueue())
                .to(annulationExchange())
                .with(ROUTING_KEY);
    }

    // ==========================================
    // DEAD LETTER EXCHANGE
    // ==========================================

    @Bean
    public DirectExchange deadLetterExchange() {

        return new DirectExchange(DLX, true, false);
    }

    // ==========================================
    // DEAD LETTER QUEUE
    // ==========================================

    @Bean
    public Queue deadLetterQueue() {

        return QueueBuilder.durable(DLQ).build();
    }

    @Bean
    public Binding deadLetterBinding() {

        return BindingBuilder
                .bind(deadLetterQueue())
                .to(deadLetterExchange())
                .with(DLQ_ROUTING_KEY);
    }

    // ==========================================
    // RABBIT TEMPLATE
    // ==========================================

    @Bean
    public RabbitTemplate rabbitTemplate(
            ConnectionFactory connectionFactory,
            MessageConverter jsonMessageConverter) {

        RabbitTemplate template =
                new RabbitTemplate(connectionFactory);

        template.setMessageConverter(jsonMessageConverter);
        template.setMandatory(true);

        return template;
    }
}