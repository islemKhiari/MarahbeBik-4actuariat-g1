package tn.esprit.prestations.dto;

import java.net.URI;
import java.util.LinkedHashSet;
import java.util.List;

// Les photos sont des adresses. Le serveur ne télécharge jamais leur contenu.
public record InfosPrestation(Integer dureeMinutes, String rendezVous, String inclus,
                             String aPrevoir, List<String> photos) {
    public InfosPrestation normaliser() {
        if (dureeMinutes != null && (dureeMinutes < 1 || dureeMinutes > 1440))
            throw new IllegalArgumentException("La durée doit être comprise entre 1 et 1 440 minutes.");
        var images = new LinkedHashSet<String>();
        if (photos != null) {
            if (photos.size() > 6) throw new IllegalArgumentException("Six photos maximum.");
            for (String url : photos) {
                if (url == null || !adresseValide(url.strip()) || !images.add(url.strip()))
                    throw new IllegalArgumentException("Vérifiez les adresses des photos.");
            }
        }
        return new InfosPrestation(dureeMinutes, texte(rendezVous, 255), texte(inclus, 600),
                texte(aPrevoir, 600), List.copyOf(images));
    }

    private static String texte(String valeur, int limite) {
        if (valeur == null || valeur.isBlank()) return null;
        if (valeur.strip().length() > limite) throw new IllegalArgumentException("Texte trop long.");
        return valeur.strip();
    }

    private static boolean adresseValide(String url) {
        if (url.length() > 1024) return false;
        if (url.matches("/assets/prestations/[a-zA-Z0-9_-]+[.](?i:jpg|jpeg|png|webp|avif)")) return true;
        URI uri = URI.create(url);
        return "https".equalsIgnoreCase(uri.getScheme()) && uri.getHost() != null
                && uri.getUserInfo() == null;
    }
}
