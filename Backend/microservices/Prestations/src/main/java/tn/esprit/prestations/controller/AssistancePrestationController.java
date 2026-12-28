package tn.esprit.prestations.controller;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import tn.esprit.prestations.service.ServicesHote;
import java.security.Principal;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.*;
import java.util.function.Supplier;

@RestController
@RequestMapping("/api/prestations/assistance")
@PreAuthorize("hasRole('HOTE')")
public class AssistancePrestationController {
    private final ServicesHote services;
    private final Semaphore actif = new Semaphore(3);
    private final Map<String,Integer> compteurs = new java.util.HashMap<>();
    private long minute;
    private record Travail(String utilisateur, long expiration, CompletableFuture<String> resultat) {}
    private final Map<UUID,Travail> travaux = new ConcurrentHashMap<>();
    private final ExecutorService pool = Executors.newFixedThreadPool(3);

    @jakarta.annotation.PreDestroy
    void fermer() { pool.shutdownNow(); }

    private Map<String,String> lancer(Principal utilisateur,Supplier<String> action) {
        limiter(utilisateur);
        var id = UUID.randomUUID();
        var resultat = CompletableFuture.supplyAsync(action,pool).whenComplete((r,e)->actif.release());
        travaux.put(id,new Travail(utilisateur.getName(),System.currentTimeMillis()+90000,resultat));
        CompletableFuture.delayedExecutor(90,TimeUnit.SECONDS).execute(()->travaux.remove(id));
        return Map.of("id",id.toString());
    }

    @PreAuthorize("hasAnyRole('HOTE','VOYAGEUR')")
    @GetMapping("/resultats/{id}")
    public Map<String,String> resultat(@PathVariable UUID id,Principal utilisateur) {
        var travail = travaux.get(id);
        if (travail==null || !travail.utilisateur().equals(utilisateur.getName()) || travail.expiration()<System.currentTimeMillis())
            throw new ResponseStatusException(HttpStatus.NOT_FOUND,"Demande introuvable ou expirée.");
        if (!travail.resultat().isDone()) return Map.of("etat","attente");
        try {
            return Map.of("etat","termine","valeur",travail.resultat().join());
        } catch (CompletionException e) {
            if (e.getCause() instanceof ResponseStatusException ex) throw ex;
            if (e.getCause() instanceof IllegalArgumentException ex) throw ex;
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,"Service indisponible.");
        }
    }

    public AssistancePrestationController(@Value("${groq.api.key:}") String groq,
            @Value("${cloudinary.cloud.name:}") String cloud,
            @Value("${cloudinary.api.key:}") String key,
            @Value("${cloudinary.api.secret:}") String secret) {
        services = new ServicesHote(groq, cloud, key, secret);
    }

    private synchronized void limiter(Principal utilisateur) {
        long maintenant = System.currentTimeMillis()/60000;
        if (minute != maintenant) {
            compteurs.clear();
            minute = maintenant;
        }
        if (compteurs.merge(utilisateur.getName(),1,Integer::sum)>12 || !actif.tryAcquire())
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,"Réessayez dans une minute.");
    }

    public record Question(String question) {}

    @PreAuthorize("hasRole('VOYAGEUR')")
    @PostMapping("/recherche")
    public Map<String,String> recherche(@RequestBody Question demande, Principal utilisateur) {
        String texte = demande.question()==null ? "" : demande.question().strip();
        if (texte.length()<4 || texte.length()>500)
            throw new IllegalArgumentException("La demande doit contenir entre 4 et 500 caractères.");
        return lancer(utilisateur,()->services.comprendre(texte));
    }

    @PostMapping("/texte")
    public Map<String,String> texte(@RequestBody ServicesHote.Demande demande, Principal utilisateur) {
        if (demande.titre()==null || demande.titre().length()>255 || (demande.description()!=null && demande.description().length()>1000))
            throw new IllegalArgumentException("Vérifiez le titre et la description.");
        return lancer(utilisateur,()->services.rediger(demande));
    }

    @PostMapping("/photo")
    public Map<String,String> photo(@RequestBody Photo photo, Principal utilisateur) {
        if (photo.jpeg()==null || photo.jpeg().length()>4_000_000)
            throw new IllegalArgumentException("Fichier absent ou trop grand.");
        return lancer(utilisateur,()->services.photo(photo.jpeg()));
    }

    public record Photo(String jpeg) {}
}
