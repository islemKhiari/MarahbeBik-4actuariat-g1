package tn.esprit.ms1_hebergement.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import tn.esprit.ms1_hebergement.client.FrankfurterClient;
import tn.esprit.ms1_hebergement.client.FrankfurterClient.Taux;
import tn.esprit.ms1_hebergement.dto.PrixConvertiResponse;
import tn.esprit.ms1_hebergement.exception.RequeteInvalideException;
import tn.esprit.ms1_hebergement.exception.ServiceExterneException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
@RequiredArgsConstructor
public class DeviseService {

    private static final List<String> DEVISES = List.of("EUR", "USD", "GBP");
    private static final Duration DUREE_CACHE = Duration.ofHours(6);

    private final ChambreService chambreService;
    private final FrankfurterClient frankfurter;

    // Les taux changent peu dans la journée : on évite de rappeler l'API à chaque visite
    private final Map<String, TauxEnCache> cache = new ConcurrentHashMap<>();

    private record TauxEnCache(Taux taux, Instant date) {}

    public PrixConvertiResponse convertirPrix(Long chambreId, String devise) {
        String code = devise.trim().toUpperCase(Locale.ROOT);
        if (!DEVISES.contains(code)) {
            throw new RequeteInvalideException("Devise non gérée : choisir EUR, USD ou GBP");
        }
        BigDecimal prix = chambreService.trouver(chambreId).prixParNuit(); // 404 si la chambre n'existe pas
        Taux taux = trouverTaux(code);
        BigDecimal converti = prix.multiply(taux.rate()).setScale(2, RoundingMode.HALF_UP);
        return new PrixConvertiResponse(chambreId, prix, code, converti, taux.rate(), taux.date());
    }

    private Taux trouverTaux(String code) {
        TauxEnCache enCache = cache.get(code);
        if (enCache != null && enCache.date().plus(DUREE_CACHE).isAfter(Instant.now())) {
            return enCache.taux();
        }
        Taux taux = frankfurter.tauxDepuisDinar(code);
        if (taux == null || taux.rate() == null) {
            throw new ServiceExterneException("Réponse du service de change invalide", null);
        }
        cache.put(code, new TauxEnCache(taux, Instant.now()));
        return taux;
    }
}
