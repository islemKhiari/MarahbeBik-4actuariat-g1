package tn.esprit.prestations;

import org.hibernate.boot.MetadataSources;
import org.hibernate.boot.registry.StandardServiceRegistryBuilder;
import org.junit.jupiter.api.Test;
import tn.esprit.prestations.entity.Prestation;
import tn.esprit.prestations.entity.ReservationPrestation;
import tn.esprit.prestations.entity.VerrouVoyageur;

import java.sql.DriverManager;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;

class EvolutionSchemaTest {
    @Test
    void ajoutDesColonnesSurUneBaseDejaRemplie() throws Exception {
        String url = "jdbc:h2:mem:test_" + UUID.randomUUID() + ";MODE=MySQL";
        try (var connexion = DriverManager.getConnection(url, "sa", "");
             var sql = connexion.createStatement()) {
            sql.execute("""
                CREATE TABLE prestations(id BIGINT PRIMARY KEY, titre VARCHAR(255) NOT NULL,
                 description VARCHAR(1000), prix NUMERIC(38,2) NOT NULL, date TIMESTAMP,
                 active BOOLEAN, capacite_max INTEGER, hebergement_id BIGINT NOT NULL, categorie VARCHAR(50))
                """);
            sql.execute("""
                CREATE TABLE reservations_prestations(id BIGINT PRIMARY KEY, voyageur_id VARCHAR(255) NOT NULL,
                 reservation_sejour_id BIGINT NOT NULL, nombre_places INTEGER NOT NULL,
                 date_reservation TIMESTAMP NOT NULL, creneau TIMESTAMP, prix_unitaire NUMERIC(19,2),
                 nom_voyageur VARCHAR(255), statut VARCHAR(40) NOT NULL, prestation_id BIGINT NOT NULL)
                """);
            sql.execute("INSERT INTO prestations VALUES (1,'Visite',NULL,25,CURRENT_TIMESTAMP,TRUE,4,1,'CULTURE')");
            sql.execute("""
                INSERT INTO reservations_prestations VALUES
                (1,'voyageur',3,2,CURRENT_TIMESTAMP,NULL,25,NULL,'CONFIRMEE',1)
                """);
            for (int demarrage = 1; demarrage <= 2; demarrage++) {
                var registre = new StandardServiceRegistryBuilder()
                        .applySetting("hibernate.connection.url", url)
                        .applySetting("hibernate.connection.username", "sa")
                        .applySetting("hibernate.connection.password", "")
                        .applySetting("hibernate.hbm2ddl.auto", "update")
                        .applySetting("hibernate.hbm2ddl.halt_on_error", "true").build();
                try (var fabrique = new MetadataSources(registre)
                        .addAnnotatedClass(Prestation.class).addAnnotatedClass(ReservationPrestation.class)
                        .addAnnotatedClass(VerrouVoyageur.class).buildMetadata().buildSessionFactory();
                     var session = fabrique.openSession()) {
                    var offre = session.find(Prestation.class, 1L);
                    assertEquals("Visite", offre.getTitre());
                    assertNull(offre.getPhotosUrls());
                    assertNull(offre.getDureeMinutes());
                    var inscription = session.find(ReservationPrestation.class, 1L);
                    assertEquals(2, inscription.getNombrePlaces());
                    assertNotNull(inscription.getInvites());
                    assertNotNull(inscription.getHistorique());
                    try (var tables = sql.executeQuery("SELECT COUNT(*) FROM INFORMATION_SCHEMA.TABLES " +
                            "WHERE UPPER(TABLE_NAME) IN ('PRESTATIONS_INVITES','PRESTATIONS_HISTORIQUE')")) {
                        assertTrue(tables.next());
                        assertEquals(0, tables.getInt(1));
                    }
                    if (demarrage == 1) {
                        var tx = session.beginTransaction();
                        inscription.getInvites().add("Inès Ben Ali");
                        inscription.tracer("Confirmée", inscription.getDateReservation());
                        tx.commit();
                    } else {
                        assertEquals("Inès Ben Ali", inscription.getInvites().get(0));
                        assertEquals("Confirmée", inscription.getHistorique().get(0).action());
                        assertEquals(1, inscription.getHistorique().get(0).externes());
                    }
                    assertEquals(0L, inscription.revisionActuelle());
                    assertEquals(offre.getDate(), inscription.debut());
                    assertEquals("CONFIRMEE", inscription.getStatut().name());
                } finally {
                    StandardServiceRegistryBuilder.destroy(registre);
                }
            }
        }
    }
}
