package tn.esprit.ms1_hebergement.client;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import tn.esprit.ms1_hebergement.exception.ServiceExterneException;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * Appels vers l'API externe Frankfurter (taux de change, open source, sans clé).
 * RestClient et pas OpenFeign : le token de l'utilisateur ne doit pas partir vers un site externe.
 */
@Component
public class FrankfurterClient {

    private final RestClient client;

    public FrankfurterClient(
            @Value("${app.frankfurter.url:https://api.frankfurter.dev}") String url) {
        // Délais courts : si Frankfurter est lent, MS1 ne reste pas bloqué
        SimpleClientHttpRequestFactory delais = new SimpleClientHttpRequestFactory();
        delais.setConnectTimeout(3000);
        delais.setReadTimeout(5000);
        this.client = RestClient.builder().baseUrl(url).requestFactory(delais).build();
    }

    /** Taux pour 1 dinar tunisien, ex : 1 TND = 0,30 EUR. */
    public Taux tauxDepuisDinar(String devise) {
        try {
            return client.get()
                    .uri("/v2/rate/TND/{devise}", devise)
                    .retrieve()
                    .body(Taux.class);
        } catch (RestClientException e) {
            throw new ServiceExterneException("Service de change indisponible", e);
        }
    }

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Taux(LocalDate date, BigDecimal rate) {}
}
