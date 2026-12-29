package tn.esprit.prestations.service;

import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.net.http.HttpRequest;
import java.util.Base64;
import static org.junit.jupiter.api.Assertions.*;

class ServicesHoteTest {
    private final ServicesHote service = new ServicesHote("test","demo","123","secret") {
        @Override JsonNode envoyer(HttpRequest.Builder b,String body) {
            var r = b.POST(HttpRequest.BodyPublishers.ofString(body)).build();
            var json = JsonMapper.builder().build();
            if ("api.groq.com".equals(r.uri().getHost())) {
                assertEquals("Bearer test",r.headers().firstValue("Authorization").orElseThrow());
                assertTrue(body.contains("arabe"));
                return json.readTree("{\"choices\":[{\"message\":{\"content\":\"مرحبا\"},\"finish_reason\":\"stop\"}]}");
            }
            assertEquals("api.cloudinary.com",r.uri().getHost());
            assertTrue(r.headers().firstValue("Authorization").isEmpty());
            assertFalse(body.contains("secret"));
            assertTrue(body.matches(".*&signature=[0-9a-f]{64}&file=data.*"));
            return json.readTree("{\"secure_url\":\"https://res.cloudinary.com/demo/image/upload/1.jpg\"}");
        }
    };
    @Test void rechercheNeRetournePasDeTexteLibre() {
        var filtre = new ServicesHote("test","","","") {
            @Override JsonNode envoyer(HttpRequest.Builder requete,String body) {
                var json = JsonMapper.builder().build();
                var contenu = new Criteres(3,new java.math.BigDecimal("250"),"Hammamet","","","",true);
                return json.valueToTree(java.util.Map.of("choices",java.util.List.of(java.util.Map.of(
                        "message",java.util.Map.of("content",json.writeValueAsString(contenu)),"finish_reason","stop"))));
            }
        };
        assertTrue(filtre.comprendre("Avec mes deux enfants").contains("\"places\":3"));
        assertThrows(ResponseStatusException.class,()->service.comprendre("arabe"));
    }

    @Test void traduction() {
        assertEquals("مرحبا",service.rediger(new ServicesHote.Demande("Visite","Bonjour","Culture","traduire","ar")));
    }
    @Test void refus() {
        assertThrows(IllegalArgumentException.class,()->service.photo("faux"));
        assertThrows(IllegalArgumentException.class,()->service.rediger(new ServicesHote.Demande("Balade","","Sport","traduire","en")));
        assertThrows(ResponseStatusException.class,()->new ServicesHote("","","","").rediger(
                new ServicesHote.Demande("Balade","","Sport","creer","fr")));
    }
    @Test void refusCloudinarySansDeconnexionNiFallbackGateway() {
        for (int statut : new int[]{401,403}) {
            var erreur = assertThrows(ResponseStatusException.class,()->ServicesHote.verifierAccesPhoto(statut));
            assertEquals(422,erreur.getStatusCode().value());
            assertTrue(erreur.getReason().contains(statut==403 ? "droit de création" : "identifiants"));
            assertTrue(erreur.getBody().getDetail().contains("Cloudinary"));
        }
        assertDoesNotThrow(()->ServicesHote.verifierAccesPhoto(200));
    }

    @Test void photoSignee() throws Exception {
        var out = new ByteArrayOutputStream();
        ImageIO.write(new BufferedImage(20,20,BufferedImage.TYPE_INT_RGB),"jpeg",out);
        assertEquals("https://res.cloudinary.com/demo/image/upload/1.jpg",service.photo(Base64.getEncoder().encodeToString(out.toByteArray())));
    }
}
