package tn.esprit.avis.avis.consumer;

import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;
import tn.esprit.avis.avis.config.RabbitMQConfig;
import tn.esprit.avis.avis.service.IReservationEligibleService;

import java.time.LocalDate;
import java.util.Map;

@Slf4j
@Component
@RequiredArgsConstructor
public class SejourTermineConsumer {

    private final ObjectMapper objectMapper;
    private final IReservationEligibleService reservationEligibleService;

    @RabbitListener(queues = RabbitMQConfig.SEJOUR_TERMINE_QUEUE)
    public void handleSejourTermine(String message) {
        try {
            log.info("Reçu événement séjour terminé: {}", message);
            
            Map<String, Object> event = objectMapper.readValue(message, Map.class);
            
            Long reservationSejourId = ((Number) event.get("reservationSejourId")).longValue();
            Long hebergementId = ((Number) event.get("hebergementId")).longValue();
            String voyageurId = (String) event.get("voyageurId");
            String dateFinSejourStr = (String) event.get("dateFinSejour");
            
            LocalDate dateFinSejour = LocalDate.parse(dateFinSejourStr);
            
            log.info("Traitement du séjour terminé - Reservation: {}, Hebergement: {}, Voyageur: {}", 
                    reservationSejourId, hebergementId, voyageurId);
            
            // Créer une entrée de réservation éligible pour l'avis
            reservationEligibleService.creerReservationEligible(
                    reservationSejourId, hebergementId, voyageurId, dateFinSejour);
            
            log.info("Réservation éligible créée avec succès pour l'avis: {}", reservationSejourId);
            
        } catch (Exception e) {
            log.error("Erreur lors du traitement de l'événement séjour terminé", e);
            throw new RuntimeException("Erreur lors du traitement de l'événement séjour terminé", e);
        }
    }
}
