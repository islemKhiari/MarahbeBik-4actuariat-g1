package tn.esprit.ms1_hebergement.config;

import org.springframework.amqp.core.*;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class RabbitMQConfig {

    // Exchanges
    public static final String EXCHANGE = "marhbabiik.events";
    public static final String DLX = "marhbabiik.dlx";

    // Routing keys (uniquement suppressions)
    public static final String RK_MAISON_SUPPRIMEE = "maison.supprimee";
    public static final String RK_CHAMBRE_SUPPRIMEE = "chambre.supprimee";

    // Queues par microservice destinataire
    public static final String Q_RESERVATION = "hebergement.reservation.queue";
    public static final String Q_RESERVATION_DLQ = "hebergement.reservation.queue.dlq";

    public static final String Q_PRESTATIONS = "hebergement.prestations.queue";
    public static final String Q_PRESTATIONS_DLQ = "hebergement.prestations.queue.dlq";

    public static final String Q_RECOMMANDATION = "hebergement.recommandation.queue";
    public static final String Q_RECOMMANDATION_DLQ = "hebergement.recommandation.queue.dlq";

    @Bean
    public TopicExchange marhbabiikExchange() {
        return new TopicExchange(EXCHANGE, true, false);
    }

    @Bean
    public DirectExchange deadLetterExchange() {
        return new DirectExchange(DLX, true, false);
    }

    private Queue queueAvecDlq(String queueName, String dlqName) {
        return QueueBuilder.durable(queueName)
                .withArgument("x-dead-letter-exchange", DLX)
                .withArgument("x-dead-letter-routing-key", dlqName)
                .build();
    }

    // Queues & DLQs
    @Bean public Queue reservationQueue() { return queueAvecDlq(Q_RESERVATION, Q_RESERVATION_DLQ); }
    @Bean public Queue reservationDlq() { return QueueBuilder.durable(Q_RESERVATION_DLQ).build(); }

    @Bean public Queue prestationsQueue() { return queueAvecDlq(Q_PRESTATIONS, Q_PRESTATIONS_DLQ); }
    @Bean public Queue prestationsDlq() { return QueueBuilder.durable(Q_PRESTATIONS_DLQ).build(); }

    @Bean public Queue recommandationQueue() { return queueAvecDlq(Q_RECOMMANDATION, Q_RECOMMANDATION_DLQ); }
    @Bean public Queue recommandationDlq() { return QueueBuilder.durable(Q_RECOMMANDATION_DLQ).build(); }

    // Bindings DLQ
    @Bean public Binding reservationDlqBinding() {
        return BindingBuilder.bind(reservationDlq()).to(deadLetterExchange()).with(Q_RESERVATION_DLQ);
    }
    @Bean public Binding prestationsDlqBinding() {
        return BindingBuilder.bind(prestationsDlq()).to(deadLetterExchange()).with(Q_PRESTATIONS_DLQ);
    }
    @Bean public Binding recommandationDlqBinding() {
        return BindingBuilder.bind(recommandationDlq()).to(deadLetterExchange()).with(Q_RECOMMANDATION_DLQ);
    }

    // Bindings MS2 (Réservations)
    @Bean public Binding resMaisonSupprimee() {
        return BindingBuilder.bind(reservationQueue()).to(marhbabiikExchange()).with(RK_MAISON_SUPPRIMEE);
    }
    @Bean public Binding resChambreSupprimee() {
        return BindingBuilder.bind(reservationQueue()).to(marhbabiikExchange()).with(RK_CHAMBRE_SUPPRIMEE);
    }

    // Bindings MS3 (Prestations)
    @Bean public Binding prestMaisonSupprimee() {
        return BindingBuilder.bind(prestationsQueue()).to(marhbabiikExchange()).with(RK_MAISON_SUPPRIMEE);
    }
    @Bean public Binding prestChambreSupprimee() {
        return BindingBuilder.bind(prestationsQueue()).to(marhbabiikExchange()).with(RK_CHAMBRE_SUPPRIMEE);
    }

    // Bindings MS5 (Recommandation)
    @Bean public Binding recoMaisonSupprimee() {
        return BindingBuilder.bind(recommandationQueue()).to(marhbabiikExchange()).with(RK_MAISON_SUPPRIMEE);
    }
    @Bean public Binding recoChambreSupprimee() {
        return BindingBuilder.bind(recommandationQueue()).to(marhbabiikExchange()).with(RK_CHAMBRE_SUPPRIMEE);
    }
}