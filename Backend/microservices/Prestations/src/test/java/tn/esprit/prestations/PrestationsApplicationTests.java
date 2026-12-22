package tn.esprit.prestations;

import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.web.server.ResponseStatusException;
import tn.esprit.prestations.config.KeycloakRoleConverter;
import tn.esprit.prestations.consumer.ReservationConsumer;
import tn.esprit.prestations.dto.*;
import tn.esprit.prestations.entity.*;
import tn.esprit.prestations.event.ReservationAnnuleeEvent;
import tn.esprit.prestations.exception.*;
import tn.esprit.prestations.feignClient.*;
import tn.esprit.prestations.repository.*;
import tn.esprit.prestations.service.*;

import java.math.BigDecimal;
import java.net.URI;
import java.net.http.*;
import java.time.*;
import java.util.*;
import java.util.concurrent.*;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = {
        "spring.datasource.url=jdbc:h2:mem:prestations;MODE=MySQL;DB_CLOSE_DELAY=-1;LOCK_TIMEOUT=5000",
        "spring.datasource.username=sa", "spring.datasource.password=", "spring.datasource.driver-class-name=org.h2.Driver",
        "spring.jpa.hibernate.ddl-auto=create-drop", "spring.jpa.show-sql=false",
        "eureka.client.enabled=false", "spring.cloud.discovery.enabled=false",
        "spring.rabbitmq.listener.simple.auto-startup=false", "spring.rabbitmq.dynamic=false",
        "management.health.rabbit.enabled=false", "prestations.annulation-minutes=0",
        "logging.level.org.springframework=ERROR", "logging.level.org.springframework.security=WARN",
        "logging.level.org.springframework.web=WARN"
})
class PrestationsApplicationTests {
    @Autowired ReservationPrestationService service;
    @Autowired PrestationService catalogue;
    @Autowired ReservationPrestationRepository reservations;
    @Autowired PrestationRepository prestations;
    @Autowired ReservationConsumer consommateur;
    @Autowired ReglesPrestation regles;
    @MockitoBean ReservationClient ms2;
    @MockitoBean HebergementClient ms1;
    @MockitoBean JwtDecoder decoder;
    @LocalServerPort int port;
    Long id;
    LocalDateTime demain;
    ReservationPrestationDTO demande;

    Jwt jwt(String nom, String role) {
        return Jwt.withTokenValue("test").header("typ", "JWT").subject(nom)
                .claim("preferred_username", nom).claim("name", "Prénom Nom")
                .claim("realm_access", Map.of("roles", List.of(role))).build();
    }

    void connecter(String nom, String role) {
        var jeton = jwt(nom, role);
        SecurityContextHolder.getContext().setAuthentication(
                new JwtAuthenticationToken(jeton, new KeycloakRoleConverter().convert(jeton)));
    }

    ReservationResponse sejour(Long ref, String statut, String nom, Long maison) {
        return new ReservationResponse(ref, maison, nom, demain.toLocalDate().minusDays(2),
                demain.toLocalDate().plusDays(1), statut, List.of(new ReservationResponse.Invite("Invité")));
    }

    PrestationDTO offre() {
        var p = new PrestationDTO();
        p.setHebergementId(2L);
        p.setTitre("Atelier");
        p.setCategorie("CULTURE");
        p.setCapaciteMax(3);
        p.setPrix(new BigDecimal("12.50"));
        p.setDate(demain);
        p.setAutresHoraires(List.of(demain.plusHours(2)));
        return p;
    }

    ReservationPrestationDTO demande(Long ref) {
        var d = new ReservationPrestationDTO();
        d.setReservationSejourId(ref);
        d.setPrestationId(id);
        d.setCreneau(demain);
        d.setNombrePlaces(2);
        return d;
    }

    @BeforeEach void initialiser() {
        reservations.deleteAll();
        prestations.deleteAll();
        demain = regles.maintenant().toLocalDate().plusDays(1).atTime(10, 0);
        when(ms1.findById(2L)).thenReturn(new MaisonResponse(2L, "Maison", "", "Tunis", "", List.of(), "hote"));
        when(ms2.findById(3L)).thenReturn(sejour(3L, "CONFIRMEE", "lea", 2L));
        connecter("hote", "HOTE");
        id = catalogue.ajouterPrestation(offre()).getId();
        demande = demande(3L);
        connecter("lea", "VOYAGEUR");
    }

    @AfterEach void apres() { SecurityContextHolder.clearContext(); }
    @Test void contextLoads() { assertNotNull(service); }

    @Test void sansSejour() {
        when(ms2.lister()).thenReturn(List.of());
        assertTrue(service.sejours(id).isEmpty());
    }

    @Test void unSejourEtDeuxHoraires() {
        when(ms2.lister()).thenReturn(List.of(sejour(3L, "CONFIRMEE", "lea", 2L)));
        var choix = service.sejours(id);
        assertEquals(1, choix.size());
        assertNull(choix.get(0).motif());
        assertEquals(2, choix.get(0).creneaux().size());
        assertEquals(1, service.disponibles(3L).size());
    }

    @Test void plusieursSejoursEtFiltrageParIdentite() {
        when(ms2.lister()).thenReturn(List.of(sejour(3L,"CONFIRMEE","lea",2L),
                sejour(4L,"CONFIRMEE","lea",2L), sejour(5L,"CONFIRMEE","autre",2L)));
        assertEquals(2, service.sejours(id).stream().filter(s -> s.motif() == null).count());
    }

    @Test void statutsIncompatibles() {
        for (String statut : List.of("ANNULEE","TERMINEE","REFUSEE","EN_ATTENTE")) {
            var s = sejour(3L,statut,"lea",2L);
            when(ms2.lister()).thenReturn(List.of(s));
            when(ms2.findById(3L)).thenReturn(s);
            assertNotNull(service.sejours(id).get(0).motif());
            assertThrows(ConflictException.class, () -> service.ajouterReservation(demande));
        }
    }

    @Test void autreVoyageur() {
        when(ms2.findById(3L)).thenReturn(sejour(3L,"CONFIRMEE","autre",2L));
        assertEquals(403, assertThrows(ResponseStatusException.class,
                () -> service.ajouterReservation(demande)).getStatusCode().value());
    }

    @Test void autreMaison() {
        when(ms2.findById(3L)).thenReturn(sejour(3L,"CONFIRMEE","lea",7L));
        assertThrows(ConflictException.class, () -> service.ajouterReservation(demande));
    }

    @Test void horsSejour() {
        var jour = demain.toLocalDate();
        when(ms2.findById(3L)).thenReturn(new ReservationResponse(3L,2L,"lea",
                jour.plusDays(1),jour.plusDays(3),"CONFIRMEE",List.of()));
        assertThrows(ConflictException.class, () -> service.ajouterReservation(demande));
    }

    @Test void suspensionEtPropriete() {
        connecter("autre","HOTE");
        assertThrows(ResponseStatusException.class, () -> catalogue.activer(id,false));
        assertThrows(ResponseStatusException.class, () -> catalogue.tableauHote(2L));
        assertThrows(ResponseStatusException.class, () -> catalogue.modifierPrestation(id,offre()));
        connecter("hote","HOTE");
        catalogue.activer(id,false);
        assertTrue(catalogue.afficherPrestations().isEmpty());
        connecter("lea","VOYAGEUR");
        assertThrows(ConflictException.class, () -> service.ajouterReservation(demande));
    }

    @Test void capaciteEtModification() {
        demande.setNombrePlaces(4);
        assertThrows(ConflictException.class, () -> service.ajouterReservation(demande));
        demande.setNombrePlaces(2);
        var r = service.ajouterReservation(demande);
        demande.setNombrePlaces(3);
        assertEquals(3,service.modifierReservation(r.getId(), demande).getNombrePlaces());
        assertEquals(0,catalogue.afficherPrestationParId(id).getCreneaux().get(0).placesRestantes());
        assertEquals(3,catalogue.afficherPrestationParId(id).getCreneaux().get(1).placesRestantes());
    }

    @Test void doublonEtConflitHoraire() {
        service.ajouterReservation(demande);
        assertThrows(ConflictException.class, () -> service.ajouterReservation(demande));
        connecter("hote","HOTE");
        demande.setPrestationId(catalogue.ajouterPrestation(offre()).getId());
        connecter("lea","VOYAGEUR");
        assertThrows(ConflictException.class, () -> service.ajouterReservation(demande));
    }

    @Test void prixEtHistorique() {
        demande.setPrixTotal(BigDecimal.ZERO);
        demande.setDateReservation(demain.plusDays(4));
        assertEquals(0,service.devis(demande).getPrixTotal().compareTo(new BigDecimal("25")));
        assertEquals(0,reservations.count());
        var r = service.ajouterReservation(demande);
        assertTrue(r.getDateReservation().isBefore(demain));
        connecter("hote","HOTE");
        var p = offre();
        p.setPrix(BigDecimal.TEN);
        catalogue.modifierPrestation(id,p);
        assertEquals(1,catalogue.tableauHote(2L).get(0).reservations().size());
        assertThrows(ConflictException.class, () -> catalogue.supprimerPrestation(id));
        connecter("lea","VOYAGEUR");
        assertEquals(0,service.mesReservations().get(0).getPrixTotal().compareTo(new BigDecimal("25")));
    }

    @Test void tarifNegatifEtTarifPerime() {
        connecter("hote","HOTE");
        var p = offre();
        p.setPrix(BigDecimal.ONE.negate());
        assertThrows(IllegalArgumentException.class, () -> catalogue.ajouterPrestation(p));
        connecter("lea","VOYAGEUR");
        demande.setPrixUnitaire(BigDecimal.ONE);
        assertThrows(ConflictException.class, () -> service.ajouterReservation(demande));
    }

    @Test void annulerEtReserverDeNouveau() {
        var r = service.ajouterReservation(demande);
        assertEquals("ANNULEE",service.annulerReservation(r.getId()).getStatut());
        assertEquals("ANNULEE",service.annulerReservation(r.getId()).getStatut());
        assertThrows(ConflictException.class, () -> service.modifierReservation(r.getId(), demande));
        service.ajouterReservation(demande);
    }

    @Test void annulationAutomatique() {
        service.ajouterReservation(demande);
        SecurityContextHolder.clearContext();
        assertThrows(IllegalArgumentException.class, () -> consommateur.recevoirAnnulation(
                new ReservationAnnuleeEvent("test","AUTRE",3L,2L,"lea")));
        var event = new ReservationAnnuleeEvent("test","SEJOUR_ANNULE",3L,2L,"lea");
        consommateur.recevoirAnnulation(event);
        assertEquals(0, service.annulerReservationsParSejour(event));
        assertEquals(StatutReservation.ANNULEE,reservations.findAll().get(0).getStatut());
    }

    @Test void anciennesDonneesEtHorairePasse() {
        var p = prestations.findById(id).orElseThrow();
        p.setDate(regles.maintenant().minusHours(1));
        p.setActive(null);
        prestations.save(p);
        demande.setCreneau(p.getDate());
        assertThrows(ConflictException.class, () -> service.ajouterReservation(demande));
        var r = new ReservationPrestation();
        r.setPrestation(p);
        r.setStatut(StatutReservation.CONFIRMEE);
        r.setVoyageurId("lea");
        r.setNombrePlaces(1);
        r.setDateReservation(regles.maintenant().minusDays(1));
        r.setReservationSejourId(3L);
        Long ref = reservations.save(r).getId();
        assertTrue(service.mesReservations().get(0).isTerminee());
        assertNull(service.mesReservations().get(0).getPrixTotal());
        assertThrows(ConflictException.class, () -> service.annulerReservation(ref));
        assertThrows(ConflictException.class, () -> service.modifierReservation(ref,demande));
    }

    @Test void indisponibiliteMs2() {
        when(ms2.lister()).thenThrow(new ServiceIndisponibleException("Indisponible"));
        assertThrows(ServiceIndisponibleException.class, () -> service.sejours(id));
        when(ms2.findById(3L)).thenThrow(new ServiceIndisponibleException("Indisponible"));
        assertThrows(ServiceIndisponibleException.class, () -> service.ajouterReservation(demande));
        assertEquals(0,reservations.count());
    }

    private int requete(String role) throws Exception {
        var builder = HttpRequest.newBuilder(URI.create("http://localhost:" + port
                + "/api/reservations-prestations/mes-reservations"));
        if (role != null) {
            when(decoder.decode("test")).thenReturn(jwt("lea",role));
            builder.header("Authorization", "Bearer test");
        }
        return HttpClient.newHttpClient().send(builder.build(), HttpResponse.BodyHandlers.ofString()).statusCode();
    }

    @Test void sansAuthentification() throws Exception { assertEquals(401, requete(null)); }
    @Test void mauvaisRole() throws Exception { assertEquals(403, requete("HOTE")); }
    @Test void bonRole() throws Exception { assertEquals(200, requete("VOYAGEUR")); }

    @Test void nomsDuSejourUniquement() {
        demande.setParticipants(List.of("Inconnu"));
        assertThrows(ConflictException.class, () -> service.ajouterReservation(demande));
        demande.setParticipants(List.of("Invité"));
        var r = service.ajouterReservation(demande);
        connecter("hote", "HOTE");
        assertEquals(List.of("Invité"), catalogue.tableauHote(2L).get(0).reservations().get(0).participants());
        connecter("autre", "VOYAGEUR");
        assertThrows(ResponseStatusException.class, () -> service.afficherDetail(r.getId()));
        assertThrows(ResponseStatusException.class, () -> service.annulerReservation(r.getId()));
        assertThrows(ResponseStatusException.class, () -> service.modifierReservation(r.getId(), demande));
    }

    @Test void verifierLesModificationsHote() {
        service.ajouterReservation(demande);
        connecter("hote", "HOTE");
        var dto = offre();
        dto.setCapaciteMax(1);
        assertThrows(ConflictException.class, () -> catalogue.modifierPrestation(id,dto));
        dto.setCapaciteMax(3);
        dto.setDate(demain.plusMinutes(30));
        assertThrows(ConflictException.class, () -> catalogue.modifierPrestation(id,dto));
        dto.setHebergementId(8L);
        assertThrows(ConflictException.class, () -> catalogue.modifierPrestation(id,dto));
    }

    @Test void creneauInconnuEtDeuxiemeHoraire() {
        demande.setCreneau(demain.plusMinutes(15));
        assertThrows(ConflictException.class, () -> service.ajouterReservation(demande));
        demande.setCreneau(demain.plusHours(2));
        service.ajouterReservation(demande);
        assertEquals(1, catalogue.afficherPrestationParId(id).getCreneaux().get(1).placesRestantes());
    }

    @Test void devisPuisConfirmationHttp() throws Exception {
        when(decoder.decode("test")).thenReturn(jwt("lea", "VOYAGEUR"));
        String base = "http://localhost:" + port + "/api/reservations-prestations";
        String body = """
                {"reservationSejourId":3,"prestationId":%d,"nombrePlaces":2,
                 "creneau":"%s","participants":["Invité"],"prixTotal":1}
                """.formatted(id, demain);
        var client = HttpClient.newHttpClient();
        for (var chemin : List.of("/devis", "")) {
            var request = HttpRequest.newBuilder(URI.create(base + chemin))
                    .header("Authorization", "Bearer test").header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(body)).build();
            var reponse = client.send(request,HttpResponse.BodyHandlers.ofString());
            assertEquals(chemin.isEmpty() ? 201 : 200, reponse.statusCode(), reponse.body());
            assertTrue(reponse.body().contains("\"prixTotal\":25"), reponse.body());
        }
        assertEquals(1, reservations.count());
        var demandeChoix = HttpRequest.newBuilder(URI.create(base + "/sejours-disponibles/" + id))
                .header("Authorization", "Bearer test").build();
        when(ms2.lister()).thenThrow(new ServiceIndisponibleException("Indisponible"));
        assertEquals(503, client.send(demandeChoix,HttpResponse.BodyHandlers.ofString()).statusCode());
    }

    @Test void creationHoteHttpEtCapaciteEntiere() throws Exception {
        when(decoder.decode("test")).thenReturn(jwt("hote", "HOTE"));
        var client = HttpClient.newHttpClient();
        for (var quantite : List.of("4", "1.5")) {
            String body = """
                    {"titre":"Yoga","prix":14.50,"date":"%s","capaciteMax":%s,
                     "hebergementId":2,"categorie":"SPORT","active":true,"autresHoraires":[]}
                    """.formatted(demain, quantite);
            var request = HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/api/prestations"))
                    .header("Authorization","Bearer test").header("Content-Type","application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(body)).build();
            var reponse = client.send(request,HttpResponse.BodyHandlers.ofString());
            assertEquals(quantite.equals("4") ? 201 : 400, reponse.statusCode(), reponse.body());
        }
    }

    @Test void reservationSimultaneeSurDeuxActivites() throws Exception {
        connecter("hote","HOTE");
        Long second = catalogue.ajouterPrestation(offre()).getId();
        var pool = Executors.newFixedThreadPool(2);
        var depart = new CyclicBarrier(2);
        try {
            List<Callable<Boolean>> appels = List.of(() -> reserver("lea",3L,depart,id),
                    () -> reserver("lea",3L,depart,second));
            var resultats = pool.invokeAll(appels, 15, TimeUnit.SECONDS);
            assertNotEquals(resultats.get(0).get(), resultats.get(1).get());
            assertEquals(1, reservations.count());
        } finally { pool.shutdownNow(); }
    }

    @Test void deuxVoyageursDernieresPlaces() throws Exception {
        when(ms2.findById(4L)).thenReturn(sejour(4L,"CONFIRMEE","paul",2L));
        var pool = Executors.newFixedThreadPool(2);
        var depart = new CyclicBarrier(2);
        try {
            List<Callable<Boolean>> appels = List.of(() -> reserver("lea",3L,depart,id), () -> reserver("paul",4L,depart,id));
            var resultats = pool.invokeAll(appels, 15, TimeUnit.SECONDS);
            assertNotEquals(resultats.get(0).get(), resultats.get(1).get());
            assertEquals(1, reservations.count());
        } finally { pool.shutdownNow(); }
    }

    private boolean reserver(String nom, long ref, CyclicBarrier depart, Long prestationId) throws Exception {
        connecter(nom,"VOYAGEUR");
        depart.await();
        var demande = demande(ref);
        demande.setPrestationId(prestationId);
        try { service.ajouterReservation(demande); return true; }
        catch (ConflictException ex) { return false; }
        finally { SecurityContextHolder.clearContext(); }
    }
}
