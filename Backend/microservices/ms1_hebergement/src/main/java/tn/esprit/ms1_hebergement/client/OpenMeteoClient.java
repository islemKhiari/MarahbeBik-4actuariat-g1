package tn.esprit.ms1_hebergement.client;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import tn.esprit.ms1_hebergement.exception.ServiceExterneException;

import java.time.LocalDate;
import java.util.List;

/**
 * Appels vers l'API externe Open-Meteo (gratuite, sans clé, usage non commercial).
 * On utilise RestClient et pas OpenFeign : l'intercepteur Feign du projet ajoute le token
 * de l'utilisateur à chaque appel, et ce token ne doit jamais partir vers un site externe.
 */
@Component
public class OpenMeteoClient {

    private final RestClient geocodage;
    private final RestClient meteo;

    public OpenMeteoClient(
            @Value("${app.open-meteo.geocodage-url:https://geocoding-api.open-meteo.com}") String geocodageUrl,
            @Value("${app.open-meteo.meteo-url:https://api.open-meteo.com}") String meteoUrl) {
        // Délais courts : si Open-Meteo est lent, MS1 ne reste pas bloqué
        SimpleClientHttpRequestFactory delais = new SimpleClientHttpRequestFactory();
        delais.setConnectTimeout(3000);
        delais.setReadTimeout(5000);
        this.geocodage = RestClient.builder().baseUrl(geocodageUrl).requestFactory(delais).build();
        this.meteo = RestClient.builder().baseUrl(meteoUrl).requestFactory(delais).build();
    }

    /** Cherche une ville de Tunisie. "results" est absent (null) si rien n'est trouvé. */
    public ReponseGeocodage chercherVille(String ville) {
        try {
            return geocodage.get()
                    .uri("/v1/search?name={ville}&count=1&language=fr&countryCode=TN", ville)
                    .retrieve()
                    .body(ReponseGeocodage.class);
        } catch (RestClientException e) {
            throw new ServiceExterneException("Service de localisation indisponible", e);
        }
    }

    /** Demande les prévisions jour par jour pour une position. */
    public ReponseMeteo prevoir(double latitude, double longitude, int jours) {
        try {
            return meteo.get()
                    .uri("/v1/forecast?latitude={lat}&longitude={lon}"
                                    + "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max"
                                    + "&timezone=auto&forecast_days={jours}",
                            latitude, longitude, jours)
                    .retrieve()
                    .body(ReponseMeteo.class);
        } catch (RestClientException e) {
            throw new ServiceExterneException("Service météo indisponible", e);
        }
    }

    // ---------- Format JSON renvoyé par Open-Meteo (seulement les champs utiles) ----------

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record ReponseGeocodage(List<Lieu> results) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Lieu(String name, double latitude, double longitude) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record ReponseMeteo(Jours daily) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    public record Jours(
            List<LocalDate> time,
            @JsonProperty("weather_code") List<Integer> codes,
            @JsonProperty("temperature_2m_max") List<Double> max,
            @JsonProperty("temperature_2m_min") List<Double> min,
            @JsonProperty("precipitation_probability_max") List<Integer> pluie
    ) {}
}
