package tn.esprit.ms1_hebergement.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import tn.esprit.ms1_hebergement.client.OpenMeteoClient;
import tn.esprit.ms1_hebergement.client.OpenMeteoClient.Lieu;
import tn.esprit.ms1_hebergement.client.OpenMeteoClient.ReponseGeocodage;
import tn.esprit.ms1_hebergement.dto.LocalisationResponse;
import tn.esprit.ms1_hebergement.exception.RessourceIntrouvableException;

import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
@RequiredArgsConstructor
public class LocalisationService {

    private final MaisonService maisonService;
    private final OpenMeteoClient openMeteo;

    // Une ville ne bouge pas : on garde sa position en mémoire
    private final Map<String, Lieu> lieux = new ConcurrentHashMap<>();

    public LocalisationResponse localiser(Long maisonId) {
        String ville = maisonService.chercher(maisonId).getVille().trim(); // 404 si la maison n'existe pas
        Lieu lieu = trouverLieu(ville);
        return new LocalisationResponse(maisonId, ville, lieu.latitude(), lieu.longitude());
    }

    private Lieu trouverLieu(String ville) {
        String cle = ville.toLowerCase(Locale.ROOT);
        Lieu connu = lieux.get(cle);
        if (connu != null) {
            return connu;
        }
        ReponseGeocodage reponse = openMeteo.chercherVille(ville);
        if (reponse == null || reponse.results() == null || reponse.results().isEmpty()) {
            throw new RessourceIntrouvableException("Ville introuvable en Tunisie : " + ville);
        }
        Lieu lieu = reponse.results().get(0);
        lieux.put(cle, lieu);
        return lieu;
    }
}
