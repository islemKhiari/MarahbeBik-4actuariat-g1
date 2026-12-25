
package tn.esprit.ms2_reservation.config;

import org.springframework.amqp.core.*;
import org.springframework.amqp.rabbit.connection.CachingConnectionFactory;
import org.springframework.amqp.rabbit.connection.ConnectionFactory;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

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

    // ==========================================
    // CONSTANTES
    // ==========================================

    public static final String EXCHANGE = "marhbabiik.events";

    public static final String QUEUE = "reservationAnnuleeQueue";
    public static final String ROUTING_KEY = "sejour.annule";

    public static final String TERMINE_QUEUE = "sejour.termine.queue";
    public static final String ROUTING_KEY_TERMINE = "sejour.termine";

    public static final String DLX = "marhbabiik.dlx";

    public static final String DLQ = "reservationAnnuleeQueue.dlq";
    public static final String DLQ_ROUTING_KEY = "sejour.annule.failed";

    public static final String TERMINE_DLQ = "sejour.termine.dlq";
    public static final String TERMINE_DLQ_ROUTING_KEY = "sejour.termine.failed";

    // Consommation des suppressions depuis MS1 (Hebergement)
    public static final String HEBERGEMENT_QUEUE = "hebergement.reservation.queue";
    public static final String HEBERGEMENT_DLQ = "hebergement.reservation.queue.dlq";
    public static final String RK_MAISON_SUPPRIMEE = "maison.supprimee";
    public static final String RK_CHAMBRE_SUPPRIMEE = "chambre.supprimee";

    // ==========================================
    // CONNECTION FACTORY
    // ==========================================

    @Bean
    public ConnectionFactory connectionFactory() {
        CachingConnectionFactory factory = new CachingConnectionFactory(host, port);
        factory.setUsername(username);
        factory.setPassword(password);
        factory.setPublisherConfirmType(CachingConnectionFactory.ConfirmType.CORRELATED);
        factory.setPublisherReturns(true);
        return factory;
    }

    // ==========================================
    // EXCHANGE PRINCIPAL
    // ==========================================

    @Bean
    public TopicExchange reservationExchange() {
        return new TopicExchange(EXCHANGE, true, false);
    }

    // ==========================================
    // QUEUE ANNULATION
    // ==========================================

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

    // ==========================================
    // QUEUE SEJOUR TERMINE (MS2 -> MS4)
    // ==========================================

    @Bean
    public Queue sejourTermineQueue() {
        return QueueBuilder.durable(TERMINE_QUEUE)
                .deadLetterExchange(DLX)
                .deadLetterRoutingKey(TERMINE_DLQ_ROUTING_KEY)
                .build();
    }

    @Bean
    public Binding sejourTermineBinding() {
        return BindingBuilder.bind(sejourTermineQueue())
                .to(reservationExchange())
                .with(ROUTING_KEY_TERMINE);
    }

    // ==========================================
    // DEAD LETTER EXCHANGE
    // ==========================================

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

    @Bean
    public Queue sejourTermineDlq() {
        return QueueBuilder.durable(TERMINE_DLQ).build();
    }

    @Bean
    public Binding sejourTermineDlqBinding() {
        return BindingBuilder.bind(sejourTermineDlq())
                .to(deadLetterExchange())
                .with(TERMINE_DLQ_ROUTING_KEY);
    }

    // ==========================================
    // QUEUE HEBERGEMENT (MS1 -> MS2)
    // ==========================================

    @Bean
    public Queue hebergementReservationQueue() {
        return QueueBuilder.durable(HEBERGEMENT_QUEUE)
                .withArgument("x-dead-letter-exchange", DLX)
                .withArgument("x-dead-letter-routing-key", HEBERGEMENT_DLQ)
                .build();
    }

    @Bean
    public Queue hebergementReservationDlq() {
        return QueueBuilder.durable(HEBERGEMENT_DLQ).build();
    }

    @Bean
    public Binding hebergementReservationDlqBinding() {
        return BindingBuilder.bind(hebergementReservationDlq())
                .to(deadLetterExchange())
                .with(HEBERGEMENT_DLQ);
    }

    @Bean
    public Binding maisonSupprimeeBinding() {
        return BindingBuilder.bind(hebergementReservationQueue())
                .to(reservationExchange())
                .with(RK_MAISON_SUPPRIMEE);
    }

    @Bean
    public Binding chambreSupprimeeBinding() {
        return BindingBuilder.bind(hebergementReservationQueue())
                .to(reservationExchange())
                .with(RK_CHAMBRE_SUPPRIMEE);
    }

    // ==========================================
    // RABBIT TEMPLATE
    // ==========================================

    @Bean
    public RabbitTemplate rabbitTemplate(
            ConnectionFactory connectionFactory,
            MessageConverter jsonMessageConverter) {
        RabbitTemplate template = new RabbitTemplate(connectionFactory);
        template.setMessageConverter(jsonMessageConverter);
        template.setMandatory(true);
        return template;
    }
}
