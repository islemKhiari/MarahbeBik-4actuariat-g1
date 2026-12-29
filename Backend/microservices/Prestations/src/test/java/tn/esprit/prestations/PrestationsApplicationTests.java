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
                demain.toLocalDate().plusDays(1), statut, List.of(new ReservationResponse.Invite("Invité"), new ReservationResponse.Invite("Nour"), new ReservationResponse.Invite("Ali")));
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
        demain = regles.maintenant().toLocalDate().plusDays(2).atTime(10, 0);
        when(ms1.findById(2L)).thenReturn(new MaisonResponse(2L, "Maison", "", "Tunis", "", List.of(), "hote"));
        when(ms2.findById(3L)).thenReturn(sejour(3L, "CONFIRMEE", "lea", 2L));
        connecter("hote", "HOTE");
        id = catalogue.ajouterPrestation(offre()).getId();
        demande = demande(3L);
        connecter("lea", "VOYAGEUR");
    }

    @AfterEach void apres() { SecurityContextHolder.clearContext(); }
    @Test void alertePriveeSurHoraireFutur() {
        var date = regles.maintenant().plusHours(30).withSecond(0).withNano(0);
        var dto = offre();
        dto.setDate(date);
        dto.setAutresHoraires(List.of(date.plusHours(30)));
        dto.setEnvironnement("EXTERIEUR");
        connecter("hote","HOTE");
        assertEquals("EXTERIEUR",catalogue.modifierPrestation(id,dto).getEnvironnement());
        assertThrows(ResponseStatusException.class,()->catalogue.prevenir(id,date));
        connecter("admin","ADMIN");
        assertThrows(ConflictException.class,()->catalogue.prevenir(id,date.plusHours(30)));
        assertThrows(ConflictException.class,()->catalogue.prevenir(id,date.plusMinutes(1)));
        catalogue.prevenir(id,date);
        assertEquals(List.of(date),catalogue.prevenir(id,date).getAlertesMeteo());
        connecter("hote","HOTE");
        assertEquals(List.of(date),catalogue.tableauHote(2L).get(0).prestation().getAlertesMeteo());
        assertNull(catalogue.afficherPrestationParId(id).getAlertesMeteo());
    }

    @Test void assistantControlePlacesEtInvites() {
        assertTrue(service.disponibles(3L,4).isEmpty());
        assertEquals(1,service.disponibles(3L,3).size());
        assertThrows(IllegalArgumentException.class,()->service.disponibles(3L,0));
        connecter("hote","HOTE");
        var dto = offre();
        dto.setMaxInvites(0);
        catalogue.modifierPrestation(id,dto);
        connecter("lea","VOYAGEUR");
        when(ms2.findById(3L)).thenReturn(new ReservationResponse(3L,2L,"lea",demain.toLocalDate(),
                demain.toLocalDate().plusDays(1),"CONFIRMEE", List.of(new ReservationResponse.Invite("Léa"))));
        assertTrue(service.disponibles(3L,2).isEmpty());
    }

    @Test void voyageurSeulEtInvites() {
        when(ms2.findById(3L)).thenReturn(new ReservationResponse(3L,2L,"lea",demain.toLocalDate(),
                demain.toLocalDate().plusDays(1),"CONFIRMEE", List.of(new ReservationResponse.Invite("Léa"))));
        assertThrows(ConflictException.class, () -> service.devis(demande));
        demande.setInvites(List.of("léa"));
        assertThrows(ConflictException.class, () -> service.ajouterReservation(demande));
        demande.setInvites(List.of("Ahmed Ali"));
        var r = service.ajouterReservation(demande);
        assertEquals(1,r.getHistorique().size());
        demande.setNombrePlaces(3);
        demande.setInvites(List.of("Ahmed Ali","AHMED ALI"));
        assertThrows(ConflictException.class, () -> service.modifierReservation(r.getId(), demande));
        demande.setInvites(List.of("Ahmed Ali","Nour Ben Ali"));
        var modifie = service.modifierReservation(r.getId(), demande);
        assertEquals(2,modifie.getHistorique().size());
        assertEquals(3,service.annulerReservation(r.getId()).getHistorique().size());
        connecter("hote","HOTE");
        assertEquals(2,catalogue.tableauHote(2L).get(0).reservations().get(0).invites().size());
    }

    @Test void conditionsHoteEtModeration() {
        assertThrows(ResponseStatusException.class, catalogue::supervision);
        connecter("hote","HOTE");
        var p = offre();
        p.setDelaiAnnulationMinutes(60L);
        assertThrows(IllegalArgumentException.class, () -> catalogue.modifierPrestation(id,p));
        p.setDelaiAnnulationMinutes(1440L);
        p.setDelaiModificationMinutes(43200L);
        p.setMaxInvites(0);
        catalogue.modifierPrestation(id,p);
        assertThrows(ResponseStatusException.class, () -> catalogue.moderer(id,true,"Sécurité"));
        connecter("lea","VOYAGEUR");
        demande.setInvites(List.of("Salma Test"));
        assertThrows(ConflictException.class, () -> service.devis(demande));
        demande.setInvites(List.of());
        var r = service.ajouterReservation(demande);
        assertTrue(r.isAnnulable());
        assertFalse(r.isModifiable());
        connecter("admin","ADMIN");
        assertThrows(IllegalArgumentException.class, () -> catalogue.moderer(id,true,""));
        catalogue.moderer(id,true,"Horaire à confirmer");
        assertTrue(catalogue.afficherPrestations().isEmpty());
        assertNotNull(catalogue.supervision().get(0).getMotifSuspension());
        assertNull(catalogue.afficherPrestationParId(id).getMotifSuspension());
        connecter("hote","HOTE");
        assertThrows(ConflictException.class, () -> catalogue.activer(id,true));
        catalogue.activer(id,false);
        connecter("admin","ADMIN");
        assertFalse(catalogue.moderer(id,false,null).getActive());
    }

    @Test void lectureHorsLigneDuBilletVoyageur() throws Exception {
        connecter("hote","HOTE");
        var p = offre();
        p.setTitre("Dégustation à Tunis");
        p.setInfos(new InfosPrestation(90,"Entrée du musée",null,null,List.of()));
        catalogue.modifierPrestation(id,p);
        connecter("lea","VOYAGEUR");
        var r = service.ajouterReservation(demande);
        var billet = service.billet(r.getId());
        for (var fichier : List.of(billet.png(), billet.document())) {
            var image = javax.imageio.ImageIO.read(new java.io.ByteArrayInputStream(Base64.getDecoder().decode(fichier)));
            int w = image.getWidth(), h = image.getHeight();
            var source = new com.google.zxing.RGBLuminanceSource(w,h,image.getRGB(0,0,w,h,null,0,w));
            var bitmap = new com.google.zxing.BinaryBitmap(new com.google.zxing.common.HybridBinarizer(source));
            var lu = new com.google.zxing.qrcode.QRCodeReader().decode(bitmap).getText();
            assertEquals(billet.texte(), lu);
            assertTrue(lu.contains("Dégustation à Tunis"));
            assertTrue(lu.contains("Entrée du musée"));
            assertTrue(lu.contains("2 places"));
            assertTrue(lu.contains("25.00 TND"));
            assertFalse(lu.contains("Prénom Nom"));
        }
        service.annulerReservation(r.getId());
        assertThrows(ConflictException.class, () -> service.billet(r.getId()));
    }

    @Test void billetPriveActualiseApresModification() {
        var r = service.ajouterReservation(demande);
        String code = service.billet(r.getId()).code();
        assertTrue(service.billet(r.getId()).png().startsWith("iVBOR"));
        connecter("autre","VOYAGEUR");
        assertThrows(ResponseStatusException.class, () -> service.billet(r.getId()));
        connecter("lea","VOYAGEUR");
        demande.setNombrePlaces(1);
        service.modifierReservation(r.getId(),demande);
        String nouveau = service.billet(r.getId()).code();
        assertNotEquals(code,nouveau);
        assertTrue(service.billet(r.getId()).texte().contains("1 place"));
        connecter("hote","HOTE");
        assertThrows(ResponseStatusException.class, () -> service.billet(r.getId()));
        assertEquals(1, catalogue.tableauHote(2L).get(0).reservations().get(0).nombrePlaces());
    }

    @Test void annulationMinimumPourAnciennesEtNouvellesReservations() {
        var fixe = new ReglesPrestation("Africa/Tunis",0) {
            public LocalDateTime maintenant() { return LocalDateTime.of(2028,2,28,10,0); }
        };
        var ligne = new ReservationPrestation();
        ligne.setStatut(StatutReservation.CONFIRMEE);
        ligne.setCreneau(fixe.maintenant().plusDays(1));
        ligne.setDelaiAnnulationMinutes(60L);
        assertTrue(fixe.annulable(ligne));
        ligne.setCreneau(ligne.debut().minusSeconds(1));
        assertFalse(fixe.annulable(ligne));
        ligne.setCreneau(LocalDateTime.of(2028,3,31,10,0));
        ligne.setDelaiAnnulationMois(1);
        assertEquals(LocalDateTime.of(2028,2,29,10,0),fixe.limiteAnnulation(ligne));
        var r = service.ajouterReservation(demande);
        var ancienne = reservations.findById(r.getId()).orElseThrow();
        ancienne.setCreneau(regles.maintenant().plusHours(23));
        ancienne.setDelaiAnnulationMinutes(0L);
        reservations.save(ancienne);
        assertFalse(service.afficherReservationParId(r.getId()).isAnnulable());
        assertThrows(ConflictException.class, () -> service.annulerReservation(r.getId()));
    }

    @Test void moisCalendairesConservesApresEditionDeOffre() {
        connecter("hote","HOTE");
        var p = offre();
        p.setDelaiAnnulationMois(13);
        assertThrows(IllegalArgumentException.class, () -> catalogue.modifierPrestation(id,p));
        p.setDelaiAnnulationMois(1);
        catalogue.modifierPrestation(id,p);
        connecter("lea","VOYAGEUR");
        var r = service.ajouterReservation(demande);
        assertFalse(r.isAnnulable());
        assertEquals(demain.minusMonths(1), r.getLimiteAnnulation());
        connecter("hote","HOTE");
        p.setDelaiAnnulationMois(0);
        p.setDelaiAnnulationMinutes(1440L);
        catalogue.modifierPrestation(id,p);
        connecter("lea","VOYAGEUR");
        assertEquals(demain.minusMonths(1), service.optionsModification(r.getId()).creneaux().get(0).limiteAnnulation());
        assertThrows(ConflictException.class, () -> service.annulerReservation(r.getId()));
    }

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
    @Test void resultatPriveEtAsynchrone() throws Exception {
        var client = HttpClient.newHttpClient();
        var base = "http://localhost:" + port + "/api/prestations/assistance/";
        when(decoder.decode("a")).thenReturn(jwt("proprietaire","HOTE"));
        when(decoder.decode("b")).thenReturn(jwt("autre","HOTE"));
        var post = HttpRequest.newBuilder(URI.create(base+"photo")).header("Authorization","Bearer a")
                .header("Content-Type","application/json")
                .POST(HttpRequest.BodyPublishers.ofString("{\"jpeg\":\"invalide\"}")).build();
        var rep = client.send(post,HttpResponse.BodyHandlers.ofString());
        assertEquals(200,rep.statusCode());
        var id = tools.jackson.databind.json.JsonMapper.builder().build().readTree(rep.body()).path("id").asString();
        var get = HttpRequest.newBuilder(URI.create(base+"resultats/"+id));
        assertEquals(404,client.send(get.setHeader("Authorization","Bearer b").build(),HttpResponse.BodyHandlers.ofString()).statusCode());
        int statut = 200;
        for (int i=0; i<20 && statut==200; i++) {
            Thread.sleep(25);
            statut = client.send(get.setHeader("Authorization","Bearer a").build(),HttpResponse.BodyHandlers.ofString()).statusCode();
        }
        assertEquals(400,statut);
    }

    @Test void assistanceReserveeAuxHotes() throws Exception {
        var client = HttpClient.newHttpClient();
        for (String route : List.of("texte", "photo")) {
            var requete = HttpRequest.newBuilder(URI.create("http://localhost:" + port
                    + "/api/prestations/assistance/" + route))
                    .header("Authorization","Bearer test")
                    .header("Content-Type","application/json")
                    .POST(HttpRequest.BodyPublishers.ofString("{}")).build();
            when(decoder.decode("test")).thenReturn(jwt("lea","VOYAGEUR"));
            assertEquals(403,client.send(requete,HttpResponse.BodyHandlers.ofString()).statusCode());
            when(decoder.decode("test")).thenReturn(jwt("patron","HOTE"));
            assertEquals(400,client.send(requete,HttpResponse.BodyHandlers.ofString()).statusCode());
        }
    }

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

    PrestationDTO enrichir(int duree) {
        connecter("hote", "HOTE");
        var dto = offre();
        dto.setInfos(new InfosPrestation(duree, "  Patio ", "Thé", "Chapeau",
                List.of("/assets/prestations/patio.jpg", "https://example.org/plage.webp")));
        var resultat = catalogue.modifierPrestation(id, dto);
        connecter("lea", "VOYAGEUR");
        return resultat;
    }

    @Test void photosEtCompatibiliteAncienClient() {
        var infos = enrichir(90).getInfos();
        assertEquals("Patio", infos.rendezVous());
        assertEquals(2, infos.photos().size());
        connecter("hote", "HOTE");
        catalogue.modifierPrestation(id, offre());
        assertEquals(infos, catalogue.afficherPrestationParId(id).getInfos());
        for (String url : List.of("http://exemple.org/image.jpg", "javascript:alert(1)", "data:image/png,abc",
                "/assets/prestations/../inconnu.jpg", "https://user@example.org/x")) {
            var p = offre();
            p.setInfos(new InfosPrestation(30, null, null, null, List.of(url)));
            assertThrows(IllegalArgumentException.class, () -> catalogue.ajouterPrestation(p));
        }
        assertThrows(IllegalArgumentException.class, () -> enrichir(0));
        assertThrows(IllegalArgumentException.class, () -> enrichir(1441));
    }

    @Test void chevauchementDansLesDeuxSensEtContactAutorise() {
        enrichir(120);
        var r = service.ajouterReservation(demande);
        assertEquals(Duration.ofMinutes(120), Duration.between(r.getDebutUtc(), r.getFinUtc()));
        connecter("hote", "HOTE");
        var autre = offre();
        autre.setDate(demain.minusMinutes(15));
        autre.setAutresHoraires(List.of(demain.plusMinutes(90), demain.plusMinutes(120)));
        autre.setInfos(new InfosPrestation(30, null, null, null, null));
        demande.setPrestationId(catalogue.ajouterPrestation(autre).getId());
        connecter("lea", "VOYAGEUR");
        for (var date : List.of(autre.getDate(), demain.plusMinutes(90))) {
            demande.setCreneau(date);
            assertThrows(ConflictException.class, () -> service.devis(demande));
            assertThrows(ConflictException.class, () -> service.ajouterReservation(demande));
        }
        demande.setCreneau(demain.plusMinutes(120));
        assertNotNull(service.ajouterReservation(demande).getId());
        assertThrows(ConflictException.class, () -> enrichir(150));
    }

    @Test void activiteFinissantApresLeSejour() {
        connecter("hote","HOTE");
        var p = offre();
        p.setDate(demain.plusDays(1).withHour(23));
        p.setAutresHoraires(List.of());
        p.setInfos(new InfosPrestation(61,null,null,null,null));
        catalogue.modifierPrestation(id,p);
        connecter("lea","VOYAGEUR");
        demande.setCreneau(p.getDate());
        assertTrue(service.disponibles(3L).isEmpty());
        assertThrows(ConflictException.class, () -> service.ajouterReservation(demande));
    }

    @Test void deplacementRevisionEtConservationTarif() {
        enrichir(60);
        var r = service.ajouterReservation(demande);
        connecter("hote", "HOTE");
        var p = offre();
        p.setPrix(BigDecimal.TEN);
        catalogue.modifierPrestation(id, p);
        connecter("lea","VOYAGEUR");
        assertEquals(3,service.optionsModification(r.getId()).creneaux().get(0).placesRestantes());
        demande.setRevision(r.getRevision());
        demande.setCreneau(demain.plusHours(2));
        demande.setParticipants(List.of("Invité"));
        var resultat = service.modifierReservation(r.getId(), demande);
        assertEquals(demain.plusHours(2),resultat.getCreneau());
        assertEquals(0,resultat.getPrixTotal().compareTo(new BigDecimal("25.00")));
        assertEquals(List.of("Invité"), resultat.getParticipants());
        var horaires = catalogue.afficherPrestationParId(id).getCreneaux();
        assertEquals(3,horaires.get(0).placesRestantes());
        assertEquals(1,horaires.get(1).placesRestantes());
        assertThrows(ConflictException.class, () -> service.modifierReservation(r.getId(), demande));
        assertThrows(ConflictException.class, () -> service.annulerReservation(r.getId(), r.getRevision()));
        connecter("autre","VOYAGEUR");
        assertThrows(ResponseStatusException.class, () -> service.optionsModification(r.getId()));
    }

    @Test void deplacementImpossibleConserveLesPlaces() {
        var r = service.ajouterReservation(demande);
        when(ms2.findById(4L)).thenReturn(sejour(4L,"CONFIRMEE","paul",2L));
        connecter("paul","VOYAGEUR");
        var autre = demande(4L);
        autre.setCreneau(demain.plusHours(2));
        service.ajouterReservation(autre);
        connecter("lea","VOYAGEUR");
        demande.setCreneau(autre.getCreneau());
        assertThrows(ConflictException.class, () -> service.modifierReservation(r.getId(), demande));
        assertEquals(demain, service.afficherReservationParId(r.getId()).getCreneau());
        assertEquals(1, catalogue.afficherPrestationParId(id).getCreneaux().get(0).placesRestantes());
    }

    @Test void catalogueParSejourEtConfidentialite() {
        when(ms2.lister()).thenReturn(List.of(sejour(3L,"CONFIRMEE","lea",2L),
                sejour(4L,"ANNULEE","lea",2L),sejour(5L,"CONFIRMEE","autre",2L),
                sejour(6L,"CONFIRMEE","lea",7L),
                new ReservationResponse(7L,2L,"lea",demain.toLocalDate().minusDays(4),
                        regles.maintenant().toLocalDate().minusDays(1),"CONFIRMEE",List.of())));
        var sejours = service.sejoursCatalogue();
        assertEquals(2, sejours.size());
        assertEquals(1L, sejours.get(0).activitesDisponibles());
        assertEquals(0L, sejours.get(1).activitesDisponibles());
        verify(ms2,times(1)).lister();
        verify(ms2,never()).findById(anyLong());
        service.ajouterReservation(demande);
        demande.setCreneau(demain.plusHours(2));
        service.ajouterReservation(demande);
        assertEquals(0L,service.sejoursCatalogue().get(0).activitesDisponibles());
        connecter("hote","HOTE");
        assertThrows(ResponseStatusException.class, service::sejoursCatalogue);
    }

    @Test void offreEnrichieEtCatalogueVoyageurHttp() throws Exception {
        var client = HttpClient.newHttpClient();
        String base = "http://localhost:" + port + "/api";
        when(decoder.decode("hote")).thenReturn(jwt("hote","HOTE"));
        when(decoder.decode("lea")).thenReturn(jwt("lea","VOYAGEUR"));
        when(ms2.lister()).thenReturn(List.of(sejour(3L,"CONFIRMEE","lea",2L)));
        String body = """
                {"titre":"Poterie","prix":25,"date":"%s","capaciteMax":4,"hebergementId":2,
                 "categorie":"CULTURE","infos":{"dureeMinutes":90,"rendezVous":"Patio","inclus":"Argile",
                 "aPrevoir":"Tablier","photos":["/assets/prestations/atelier.webp"]}}
                """.formatted(demain);
        var requete = HttpRequest.newBuilder(URI.create(base + "/prestations/" + id))
                .header("Authorization","Bearer hote").header("Content-Type","application/json")
                .PUT(HttpRequest.BodyPublishers.ofString(body)).build();
        var reponse = client.send(requete, HttpResponse.BodyHandlers.ofString());
        assertEquals(200, reponse.statusCode(), reponse.body());
        assertTrue(reponse.body().contains("\"aPrevoir\":\"Tablier\""));
        assertTrue(reponse.body().contains("/assets/prestations/atelier.webp"));
        assertEquals(90, catalogue.afficherPrestationParId(id).getInfos().dureeMinutes());
        for (String utilisateur : List.of("hote","lea")) {
            var liste = HttpRequest.newBuilder(URI.create(base + "/reservations-prestations/mes-sejours"))
                    .header("Authorization","Bearer " + utilisateur).build();
            var result = client.send(liste, HttpResponse.BodyHandlers.ofString());
            assertEquals(utilisateur.equals("lea") ? 200 : 403, result.statusCode(), result.body());
            if (utilisateur.equals("lea")) {
                assertTrue(result.body().contains("\"activitesDisponibles\":1"));
                assertFalse(result.body().contains("identifiantVoyageur"));
            }
        }
    }

    @Test void activiteEnCoursPuisTerminee() {
        var r = new ReservationPrestation();
        r.setStatut(StatutReservation.CONFIRMEE);
        r.setCreneau(regles.maintenant().minusMinutes(15));
        r.setDureeMinutes(30);
        assertFalse(regles.terminee(r));
        assertFalse(regles.modifiable(r));
        r.setDureeMinutes(10);
        assertTrue(regles.terminee(r));
    }

    @Test void optionsEtAnnulationHttp() throws Exception {
        var r = service.ajouterReservation(demande);
        when(decoder.decode("test")).thenReturn(jwt("lea", "VOYAGEUR"));
        String base = "http://localhost:" + port + "/api/reservations-prestations/" + r.getId();
        var client = HttpClient.newHttpClient();
        var options = HttpRequest.newBuilder(URI.create(base + "/options-modification"))
                .header("Authorization","Bearer test").build();
        var reponse = client.send(options,HttpResponse.BodyHandlers.ofString());
        assertEquals(200, reponse.statusCode(), reponse.body());
        assertTrue(reponse.body().contains("placesRestantes"));
        for (long revision : new long[] {99, r.getRevision()}) {
            var req = HttpRequest.newBuilder(URI.create(base + "/annuler?revision=" + revision))
                    .header("Authorization","Bearer test").method("PATCH", HttpRequest.BodyPublishers.noBody()).build();
            assertEquals(revision == 99 ? 409 : 200, client.send(req,HttpResponse.BodyHandlers.ofString()).statusCode());
        }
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
