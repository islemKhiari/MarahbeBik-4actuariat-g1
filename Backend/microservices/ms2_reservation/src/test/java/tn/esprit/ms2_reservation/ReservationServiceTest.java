
package tn.esprit.ms2_reservation;

import feign.FeignException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import io.github.resilience4j.circuitbreaker.CircuitBreakerRegistry;
import io.github.resilience4j.circuitbreaker.CircuitBreaker;
import tn.esprit.ms2_reservation.client.HebergementClient;
import tn.esprit.ms2_reservation.client.HebergementClient.ChambreDistante;
import tn.esprit.ms2_reservation.client.HebergementClient.EquipementDistant;
import tn.esprit.ms2_reservation.client.HebergementClient.MaisonDistante;
import tn.esprit.ms2_reservation.dto.ChangementStatutRequest;
import tn.esprit.ms2_reservation.dto.InviteRequest;
import tn.esprit.ms2_reservation.dto.ReservationRequest;
import tn.esprit.ms2_reservation.dto.ReservationResponse;
import tn.esprit.ms2_reservation.entity.PolitiqueAnnulation;
import tn.esprit.ms2_reservation.entity.Reservation;
import tn.esprit.ms2_reservation.entity.StatutReservation;
import tn.esprit.ms2_reservation.event.ReservationAnnuleeEvent;
import tn.esprit.ms2_reservation.exception.RequeteInvalideException;
import tn.esprit.ms2_reservation.exception.RessourceIntrouvableException;
import tn.esprit.ms2_reservation.exception.ServiceIndisponibleException;
import tn.esprit.ms2_reservation.repository.ReservationRepository;
import tn.esprit.ms2_reservation.service.BlocDisponibiliteService;
import tn.esprit.ms2_reservation.service.PolitiqueAnnulationService;
import tn.esprit.ms2_reservation.service.ReservationService;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class ReservationServiceTest {

    @Mock
    ReservationRepository reservationRepository;

    @Mock
    PolitiqueAnnulationService politiqueService;

    @Mock
    BlocDisponibiliteService blocService;

    @Mock
    HebergementClient hebergementClient;
    @Mock
    CircuitBreakerRegistry circuitBreakerRegistry;
    @Mock
    ApplicationEventPublisher eventPublisher;

    @InjectMocks
    ReservationService service;

    private LocalDate arrivee;
    private LocalDate depart;
    private PolitiqueAnnulation politique;

    @BeforeEach
    void preparer() {

        arrivee = LocalDate.now(ZoneOffset.UTC).plusDays(10);
        depart = arrivee.plusDays(3);

        politique = new PolitiqueAnnulation();
        politique.setNom("Flexible");
        politique.setDelaiGratuitHeures(48);
        politique.setPourcentagePenalite(50);
        politique.setActive(true);

        when(politiqueService.choisirPourReservation(any()))
                .thenReturn(politique);

        when(blocService.estDisponible(any(), any(), any()))
                .thenReturn(true);

        when(reservationRepository.save(any(Reservation.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        // Configuration du Circuit Breaker pour les tests
        when(circuitBreakerRegistry.circuitBreaker("hebergement"))
                .thenReturn(CircuitBreaker.ofDefaults("hebergement"));
    }

    // --------------------------------------------------
    // Helpers
    // --------------------------------------------------

    private MaisonDistante maison() {

        ChambreDistante chambre = new ChambreDistante(
                10L,
                2,
                new BigDecimal("100.00"),
                List.of(
                        new EquipementDistant(1L, new BigDecimal("10.00")),
                        new EquipementDistant(2L, new BigDecimal("5.00"))
                )
        );

        return new MaisonDistante(
                1L,
                "hote-456",
                List.of(chambre)
        );
    }

    private ReservationRequest demande(
            LocalDate dateArrivee,
            LocalDate dateDepart,
            int nombreVoyageurs) {

        List<InviteRequest> voyageurs = new ArrayList<>();

        for (int i = 0; i < nombreVoyageurs; i++) {
            voyageurs.add(new InviteRequest("Voyageur " + i, 30));
        }

        return new ReservationRequest(
                1L,
                10L,
                dateArrivee,
                dateDepart,
                voyageurs,
                null
        );
    }

    private Authentication utilisateur(String username, String role) {

        return new UsernamePasswordAuthenticationToken(
                username,
                null,
                List.of(new SimpleGrantedAuthority("ROLE_" + role))
        );
    }

    private Reservation reservationConfirmee(LocalDate dateArrivee) {

        Reservation r = new Reservation();

        r.setIdentifiant(1L);
        r.setIdentifiantHebergement(1L);
        r.setIdentifiantChambre(10L);
        r.setIdentifiantVoyageur("user-123");
        r.setIdentifiantHote("hote-456");
        r.setDateArrivee(dateArrivee);
        r.setDateDepart(dateArrivee.plusDays(3));
        r.setPrixTotal(new BigDecimal("345.00"));
        r.setStatut(StatutReservation.CONFIRMEE);
        r.setPolitiqueAnnulation(politique);

        return r;
    }

    // --------------------------------------------------
    // Tests création de réservation
    // --------------------------------------------------

    @Test
    void creerCalculeLePrixEtBloqueLaChambre() {

        when(hebergementClient.trouverMaison(1L))
                .thenReturn(maison());

        ReservationResponse reponse = service.creer(
                demande(arrivee, depart, 2),
                "user-123"
        );

        // 3 nuits x (100 + 10 + 5) = 345
        assertEquals(new BigDecimal("345.00"), reponse.prixTotal());
        assertEquals(StatutReservation.CONFIRMEE, reponse.statut());
        assertEquals("hote-456", reponse.identifiantHote());
        assertEquals(2, reponse.voyageurs().size());
        assertEquals(1, reponse.historique().size());

        verify(blocService).bloquerPourReservation(
                eq(10L),
                any(),
                eq(arrivee),
                eq(depart)
        );

        verify(reservationRepository).save(argThat(
                r -> "user-123".equals(r.getIdentifiantVoyageur())
        ));
    }

    @Test
    void creerRefuseUneDateDArriveeDansLePasse() {

        LocalDate hier = LocalDate.now(ZoneOffset.UTC).minusDays(1);

        assertThrows(
                RequeteInvalideException.class,
                () -> service.creer(
                        demande(hier, hier.plusDays(2), 1),
                        "user-123"
                )
        );

        verifyNoInteractions(hebergementClient);
    }

    @Test
    void creerRefuseUnDepartNonPosterieurALArrivee() {

        assertThrows(
                RequeteInvalideException.class,
                () -> service.creer(
                        demande(arrivee, arrivee, 1),
                        "user-123"
                )
        );

        verifyNoInteractions(hebergementClient);
    }

    @Test
    void creerRefuseSiLaCapaciteEstDepassee() {

        when(hebergementClient.trouverMaison(1L))
                .thenReturn(maison());

        assertThrows(
                RequeteInvalideException.class,
                () -> service.creer(
                        demande(arrivee, depart, 3),
                        "user-123"
                )
        );

        verify(reservationRepository, never()).save(any());
    }

    @Test
    void creerRefuseSiLaChambreEstIndisponible() {

        when(hebergementClient.trouverMaison(1L))
                .thenReturn(maison());

        when(blocService.estDisponible(10L, arrivee, depart))
                .thenReturn(false);

        assertThrows(
                RequeteInvalideException.class,
                () -> service.creer(
                        demande(arrivee, depart, 1),
                        "user-123"
                )
        );

        verify(reservationRepository, never()).save(any());

        verify(blocService, never()).bloquerPourReservation(
                any(),
                any(),
                any(),
                any()
        );
    }

    @Test
    void creerRefuseUneChambreQuiNAppartientPasALaMaison() {

        when(hebergementClient.trouverMaison(1L))
                .thenReturn(maison());

        ReservationRequest autreChambre = new ReservationRequest(
                1L,
                99L,
                arrivee,
                depart,
                List.of(new InviteRequest("Ali", 30)),
                null
        );

        assertThrows(
                RessourceIntrouvableException.class,
                () -> service.creer(autreChambre, "user-123")
        );
    }

    @Test
    void creerTraduitUne404DeMs1EnRessourceIntrouvable() {

        when(hebergementClient.trouverMaison(1L))
                .thenThrow(mock(FeignException.NotFound.class));

        assertThrows(
                RessourceIntrouvableException.class,
                () -> service.creer(
                        demande(arrivee, depart, 1),
                        "user-123"
                )
        );
    }

    @Test
    void creerTraduitUneErreurDeMs1EnServiceIndisponible() {

        when(hebergementClient.trouverMaison(1L))
                .thenThrow(mock(FeignException.class));

        assertThrows(
                ServiceIndisponibleException.class,
                () -> service.creer(
                        demande(arrivee, depart, 1),
                        "user-123"
                )
        );
    }

    // --------------------------------------------------
    // Tests annulation
    // --------------------------------------------------

    @Test
    void annulerLibereLaChambreEtAjouteUneLigneDHistorique() {

        Reservation reservation = reservationConfirmee(arrivee);

        when(reservationRepository.trouverParIdAvecVerrou(1L))
                .thenReturn(Optional.of(reservation));

        Authentication voyageur = utilisateur("user-123", "VOYAGEUR");

        ReservationResponse reponse = service.annuler(
                1L,
                new ChangementStatutRequest("Imprévu"),
                voyageur
        );

        assertEquals(StatutReservation.ANNULEE, reponse.statut());
        assertNotNull(reponse.dateAnnulation());
        assertEquals(0, reponse.montantPenalite().signum());
        assertEquals(1, reponse.historique().size());

        verify(blocService).libererPourReservation(1L);

        ArgumentCaptor<Object> captor = ArgumentCaptor.forClass(Object.class);

        verify(eventPublisher).publishEvent(captor.capture());

        Object evenement = captor.getValue();

        assertNotNull(evenement);
        assertTrue(evenement instanceof ReservationAnnuleeEvent);

        ReservationAnnuleeEvent event =
                (ReservationAnnuleeEvent) evenement;

        assertEquals("SEJOUR_ANNULE", event.eventType());
        assertEquals(1L, event.reservationSejourId());
        assertEquals(1L, event.hebergementId());
        assertEquals("user-123", event.voyageurId());
    }

    @Test
    void annulerLeJourDeLArriveeEstRefuse() {

        LocalDate aujourdHui = LocalDate.now(ZoneOffset.UTC);

        Reservation reservation = reservationConfirmee(aujourdHui);

        when(reservationRepository.trouverParIdAvecVerrou(1L))
                .thenReturn(Optional.of(reservation));

        Authentication voyageur = utilisateur("user-123", "VOYAGEUR");

        assertThrows(
                RequeteInvalideException.class,
                () -> service.annuler(
                        1L,
                        new ChangementStatutRequest("Imprévu"),
                        voyageur
                )
        );

        assertEquals(StatutReservation.CONFIRMEE, reservation.getStatut());

        verifyNoInteractions(eventPublisher);
        verify(blocService, never()).libererPourReservation(1L);
    }

    @Test
    void annulerUneReservationIntrouvableLeve404() {

        when(reservationRepository.trouverParIdAvecVerrou(42L))
                .thenReturn(Optional.empty());

        Authentication voyageur = utilisateur("user-123", "VOYAGEUR");

        assertThrows(
                RessourceIntrouvableException.class,
                () -> service.annuler(
                        42L,
                        new ChangementStatutRequest(null),
                        voyageur
                )
        );
    }

    // --------------------------------------------------
    // Tests terminer le séjour
    // --------------------------------------------------

    @Test
    void terminerAlaDateDeDepartEstAccepte() {

        LocalDate aujourdHui = LocalDate.now(ZoneOffset.UTC);

        Reservation reservation = reservationConfirmee(
                aujourdHui.minusDays(3)
        );

        when(reservationRepository.trouverParIdAvecVerrou(1L))
                .thenReturn(Optional.of(reservation));

        Authentication hote = utilisateur("hote-456", "HOTE");

        ReservationResponse reponse = service.terminer(
                1L,
                new ChangementStatutRequest("Séjour terminé"),
                hote
        );

        assertEquals(StatutReservation.TERMINEE, reponse.statut());
    }

    @Test
    void terminerAvantLaDateDeDepartEstRefuse() {

        LocalDate aujourdHui = LocalDate.now(ZoneOffset.UTC);

        Reservation reservation = reservationConfirmee(
                aujourdHui.minusDays(2)
        );

        when(reservationRepository.trouverParIdAvecVerrou(1L))
                .thenReturn(Optional.of(reservation));

        Authentication hote = utilisateur("hote-456", "HOTE");

        assertThrows(
                RequeteInvalideException.class,
                () -> service.terminer(
                        1L,
                        new ChangementStatutRequest(null),
                        hote
                )
        );

        assertEquals(StatutReservation.CONFIRMEE, reservation.getStatut());

        verifyNoInteractions(eventPublisher);
    }

    @Test
    void terminerUneReservationIntrouvableLeve404() {

        when(reservationRepository.trouverParIdAvecVerrou(42L))
                .thenReturn(Optional.empty());

        Authentication hote = utilisateur("hote-456", "HOTE");

        assertThrows(
                RessourceIntrouvableException.class,
                () -> service.terminer(
                        42L,
                        new ChangementStatutRequest(null),
                        hote
                )
        );
    }

    // --------------------------------------------------
    // Tests sécurité et propriété des réservations
    // --------------------------------------------------

    @Test
    void voyageurNePeutPasAnnulerLaReservationDUnAutreVoyageur() {

        Reservation reservation = reservationConfirmee(arrivee);

        when(reservationRepository.trouverParIdAvecVerrou(1L))
                .thenReturn(Optional.of(reservation));

        Authentication autreVoyageur = utilisateur(
                "voyageur-999",
                "VOYAGEUR"
        );

        assertThrows(
                AccessDeniedException.class,
                () -> service.annuler(
                        1L,
                        new ChangementStatutRequest("Imprévu"),
                        autreVoyageur
                )
        );

        verify(blocService, never()).libererPourReservation(1L);
        verifyNoInteractions(eventPublisher);
    }

    @Test
    void hoteNePeutPasTerminerLaReservationDUnAutreHote() {

        Reservation reservation = reservationConfirmee(
                LocalDate.now(ZoneOffset.UTC).minusDays(3)
        );

        when(reservationRepository.trouverParIdAvecVerrou(1L))
                .thenReturn(Optional.of(reservation));

        Authentication autreHote = utilisateur(
                "hote-999",
                "HOTE"
        );

        assertThrows(
                AccessDeniedException.class,
                () -> service.terminer(
                        1L,
                        new ChangementStatutRequest("Séjour terminé"),
                        autreHote
                )
        );

        verifyNoInteractions(eventPublisher);
    }

    @Test
    void voyageurNePeutPasTerminerUneReservation() {

        Reservation reservation = reservationConfirmee(
                LocalDate.now(ZoneOffset.UTC).minusDays(3)
        );

        when(reservationRepository.trouverParIdAvecVerrou(1L))
                .thenReturn(Optional.of(reservation));

        Authentication voyageur = utilisateur(
                "user-123",
                "VOYAGEUR"
        );

        assertThrows(
                AccessDeniedException.class,
                () -> service.terminer(
                        1L,
                        new ChangementStatutRequest("Séjour terminé"),
                        voyageur
                )
        );

        verifyNoInteractions(eventPublisher);
    }
}
