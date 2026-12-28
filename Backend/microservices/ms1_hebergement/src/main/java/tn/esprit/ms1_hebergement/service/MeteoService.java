package tn.esprit.ms1_hebergement.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import tn.esprit.ms1_hebergement.client.OpenMeteoClient;
import tn.esprit.ms1_hebergement.client.OpenMeteoClient.Jours;
import tn.esprit.ms1_hebergement.client.OpenMeteoClient.Lieu;
import tn.esprit.ms1_hebergement.client.OpenMeteoClient.ReponseGeocodage;
import tn.esprit.ms1_hebergement.client.OpenMeteoClient.ReponseMeteo;
import tn.esprit.ms1_hebergement.dto.MeteoResponse;
import tn.esprit.ms1_hebergement.dto.MeteoResponse.Prevision;
import tn.esprit.ms1_hebergement.exception.RequeteInvalideException;
import tn.esprit.ms1_hebergement.exception.RessourceIntrouvableException;
import tn.esprit.ms1_hebergement.exception.ServiceExterneException;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
@RequiredArgsConstructor
public class MeteoService {

    private static final Duration DUREE_CACHE = Duration.ofMinutes(30);
    private static final int JOURS_MAX = 16; // limite d'Open-Meteo

    private final MaisonService maisonService;
    private final OpenMeteoClient openMeteo;

    // Caches en mémoire : évitent de rappeler Open-Meteo à chaque visite de page
    private final Map<String, Lieu> lieux = new ConcurrentHashMap<>();
    private final Map<String, MeteoEnCache> meteos = new ConcurrentHashMap<>();

    private record MeteoEnCache(List<Prevision> previsions, Instant date) {}

    public MeteoResponse meteo(Long maisonId, int jours) {
        if (jours < 1 || jours > JOURS_MAX) {
            throw new RequeteInvalideException("jours doit être entre 1 et " + JOURS_MAX);
        }
        String ville = maisonService.chercher(maisonId).getVille(); // 404 si la maison n'existe pas
        String cle = cle(ville) + "|" + jours;

        MeteoEnCache enCache = meteos.get(cle);
        if (enCache == null || enCache.date().plus(DUREE_CACHE).isBefore(Instant.now())) {
            Lieu lieu = trouverLieu(ville);
            List<Prevision> previsions = convertir(
                    openMeteo.prevoir(lieu.latitude(), lieu.longitude(), jours));
            enCache = new MeteoEnCache(previsions, Instant.now());
            meteos.put(cle, enCache);
        }
        return new MeteoResponse(maisonId, ville, enCache.previsions(), "Open-Meteo.com (CC BY 4.0)");
    }

    private Lieu trouverLieu(String ville) {
        Lieu connu = lieux.get(cle(ville));
        if (connu != null) {
            return connu;
        }
        ReponseGeocodage reponse = openMeteo.chercherVille(ville.trim());
        if (reponse == null || reponse.results() == null || reponse.results().isEmpty()) {
            throw new RessourceIntrouvableException("Ville introuvable en Tunisie : " + ville);
        }
        Lieu lieu = reponse.results().get(0);
        lieux.put(cle(ville), lieu);
        return lieu;
    }

    // Open-Meteo renvoie une liste par mesure ; on les regroupe jour par jour
    private List<Prevision> convertir(ReponseMeteo reponse) {
        if (reponse == null || reponse.daily() == null || reponse.daily().time() == null) {
            throw new ServiceExterneException("Réponse météo invalide", null);
        }
        Jours j = reponse.daily();
        List<Prevision> resultat = new ArrayList<>();
        for (int i = 0; i < j.time().size(); i++) {
            resultat.add(new Prevision(
                    j.time().get(i),
                    decrire(valeur(j.codes(), i)),
                    valeur(j.min(), i),
                    valeur(j.max(), i),
                    valeur(j.pluie(), i)));
        }
        return resultat;
    }

    private static <T> T valeur(List<T> liste, int i) {
        return liste != null && i < liste.size() ? liste.get(i) : null;
    }

    private static String cle(String ville) {
        return ville.trim().toLowerCase(Locale.ROOT);
    }

    // Codes météo internationaux (WMO) -> texte français
    static String decrire(Integer code) {
        if (code == null) {
            return "Inconnu";
        }
        return switch (code) {
            case 0 -> "Ciel dégagé";
            case 1, 2 -> "Peu nuageux";
            case 3 -> "Couvert";
            case 45, 48 -> "Brouillard";
            case 51, 53, 55, 56, 57 -> "Bruine";
            case 61, 63, 65, 66, 67 -> "Pluie";
            case 71, 73, 75, 77, 85, 86 -> "Neige";
            case 80, 81, 82 -> "Averses";
            case 95, 96, 97, 99 -> "Orage";
            default -> "Inconnu";
        };
    }
}
