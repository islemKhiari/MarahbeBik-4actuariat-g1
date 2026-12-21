package tn.esprit.ms2_reservation;

import tn.esprit.ms2_reservation.service.ReservationService;
import tn.esprit.ms2_reservation.service.BlocDisponibiliteService;
import tn.esprit.ms2_reservation.service.PolitiqueAnnulationService;
import feign.FeignException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;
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
import tn.esprit.ms2_reservation.exception.RequeteInvalideException;
import tn.esprit.ms2_reservation.exception.RessourceIntrouvableException;
import tn.esprit.ms2_reservation.exception.ServiceIndisponibleException;
import tn.esprit.ms2_reservation.repository.ReservationRepository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;
import static org.mockito.Mockito.verifyNoInteractions;
import tn.esprit.ms2_reservation.service.ReservationEventPublisher;

// Tests unitaires du service (MS1, base de données et autres services simulés avec Mockito)
@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class ReservationServiceTest {

    @Mock ReservationRepository reservationRepository;
    @Mock PolitiqueAnnulationService politiqueService;
    @Mock BlocDisponibiliteService blocService;
    @Mock HebergementClient hebergementClient;
    @Mock ReservationEventPublisher eventPublisher;
    @InjectMocks ReservationService service;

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

        when(politiqueService.choisirPourReservation(any())).thenReturn(politique);
        when(blocService.estDisponible(any(), any(), any())).thenReturn(true);
        when(reservationRepository.save(any(Reservation.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
    }

    // Chambre 10 : capacité 2, 100 par nuit, deux équipements (10 + 5 de supplément)
    private MaisonDistante maison() {
        ChambreDistante chambre = new ChambreDistante(10L, 2, new BigDecimal("100.00"),
                List.of(new EquipementDistant(1L, new BigDecimal("10.00")),
                        new EquipementDistant(2L, new BigDecimal("5.00"))));
        return new MaisonDistante(1L, "hote-456", List.of(chambre));
    }

    private ReservationRequest demande(LocalDate dateArrivee, LocalDate dateDepart, int nombreVoyageurs) {
        List<InviteRequest> voyageurs = new java.util.ArrayList<>();
        for (int i = 0; i < nombreVoyageurs; i++) {
            voyageurs.add(new InviteRequest("Voyageur " + i, 30));
        }
        return new ReservationRequest(1L, 10L, "user-123", dateArrivee, dateDepart, voyageurs, null);
    }

    @Test
    void creerCalculeLePrixEtBloqueLaChambre() {
        when(hebergementClient.trouverMaison(1L)).thenReturn(maison());

        ReservationResponse reponse = service.creer(demande(arrivee, depart, 2));

        // 3 nuits x (100 + 10 + 5)
        assertEquals(new BigDecimal("345.00"), reponse.prixTotal());
        assertEquals(StatutReservation.CONFIRMEE, reponse.statut());
        assertEquals("hote-456", reponse.identifiantHote());
        assertEquals(2, reponse.voyageurs().size());
        assertEquals(1, reponse.historique().size());
        verify(blocService).bloquerPourReservation(eq(10L), any(), eq(arrivee), eq(depart));
    }

    @Test
    void creerRefuseUneDateDArriveeDansLePasse() {
        LocalDate hier = LocalDate.now(ZoneOffset.UTC).minusDays(1);
        assertThrows(RequeteInvalideException.class,
                () -> service.creer(demande(hier, hier.plusDays(2), 1)));
        verifyNoInteractions(hebergementClient);
    }

    @Test
    void creerRefuseUnDepartNonPosterieurALArrivee() {
        assertThrows(RequeteInvalideException.class,
                () -> service.creer(demande(arrivee, arrivee, 1)));
        verifyNoInteractions(hebergementClient);
    }

    @Test
    void creerRefuseSiLaCapaciteEstDepassee() {
        when(hebergementClient.trouverMaison(1L)).thenReturn(maison());

        assertThrows(RequeteInvalideException.class,
                () -> service.creer(demande(arrivee, depart, 3)));   // capacité = 2
        verify(reservationRepository, never()).save(any());
    }

    @Test
    void creerRefuseSiLaChambreEstIndisponible() {
        when(hebergementClient.trouverMaison(1L)).thenReturn(maison());
        when(blocService.estDisponible(10L, arrivee, depart)).thenReturn(false);

        assertThrows(RequeteInvalideException.class,
                () -> service.creer(demande(arrivee, depart, 1)));
        verify(reservationRepository, never()).save(any());
        verify(blocService, never()).bloquerPourReservation(any(), any(), any(), any());
    }

    @Test
    void creerRefuseUneChambreQuiNAppartientPasALaMaison() {
        when(hebergementClient.trouverMaison(1L)).thenReturn(maison());
        ReservationRequest autreChambre = new ReservationRequest(1L, 99L, "user-123", arrivee, depart,
                List.of(new InviteRequest("Ali", 30)), null);

        assertThrows(RessourceIntrouvableException.class, () -> service.creer(autreChambre));
    }

    @Test
    void creerTraduitUne404DeMs1EnRessourceIntrouvable() {
        when(hebergementClient.trouverMaison(1L)).thenThrow(mock(FeignException.NotFound.class));

        assertThrows(RessourceIntrouvableException.class,
                () -> service.creer(demande(arrivee, depart, 1)));
    }

    @Test
    void creerTraduitUneErreurDeMs1EnServiceIndisponible() {
        when(hebergementClient.trouverMaison(1L)).thenThrow(mock(FeignException.class));

        assertThrows(ServiceIndisponibleException.class,
                () -> service.creer(demande(arrivee, depart, 1)));
    }

    @Test
    void annulerLibereLaChambreEtAjouteUneLigneDHistorique() {
        Reservation reservation = reservationConfirmee(arrivee);
        when(reservationRepository.trouverParIdAvecVerrou(1L))
                .thenReturn(Optional.of(reservation));

        ReservationResponse reponse = service.annuler(1L, new ChangementStatutRequest("user-123", "Imprévu"));

        assertEquals(StatutReservation.ANNULEE, reponse.statut());
        assertNotNull(reponse.dateAnnulation());
        assertEquals(0, reponse.montantPenalite().signum());   // arrivée dans 10 jours, délai gratuit de 48 h
        assertEquals(1, reponse.historique().size());
        verify(blocService).libererPourReservation(1L);
        verify(eventPublisher).publierAnnulation(reservation);
        verify(eventPublisher, never()).publierFinSejour(any());
    }
    @Test
    void annulerLeJourDeLArriveeEstRefuse() {
        LocalDate aujourdHui = LocalDate.now(ZoneOffset.UTC);

        Reservation reservation = reservationConfirmee(aujourdHui);

        when(reservationRepository.trouverParIdAvecVerrou(1L))
                .thenReturn(Optional.of(reservation));

        assertThrows(
                RequeteInvalideException.class,
                () -> service.annuler(
                        1L,
                        new ChangementStatutRequest("user-123", "Imprévu")
                )
        );
        verifyNoInteractions(eventPublisher);

        assertEquals(StatutReservation.CONFIRMEE, reservation.getStatut());

        verify(blocService, never()).libererPourReservation(1L);
    }

    @Test
    void annulerUneReservationIntrouvableLeve404() {
        when(reservationRepository.trouverParIdAvecVerrou(42L))
                .thenReturn(Optional.empty());

        assertThrows(RessourceIntrouvableException.class,
                () -> service.annuler(42L, new ChangementStatutRequest("user-123", null)));
    }

    @Test
    void terminerAvantLeDebutDuSejourEstRefuse() {
        Reservation reservation = reservationConfirmee(arrivee);
        when(reservationRepository.trouverParIdAvecVerrou(1L))
                .thenReturn(Optional.of(reservation));

        assertThrows(RequeteInvalideException.class,
                () -> service.terminer(1L, new ChangementStatutRequest("user-123", null)));
        verifyNoInteractions(eventPublisher);
        assertEquals(StatutReservation.CONFIRMEE, reservation.getStatut());
    }
    @Test
    void terminerPublieUnEvenementVersMs4() {
        Reservation reservation = reservationConfirmee(
                LocalDate.now(ZoneOffset.UTC).minusDays(1)
        );

        when(reservationRepository.trouverParIdAvecVerrou(1L))
                .thenReturn(Optional.of(reservation));

        ReservationResponse reponse = service.terminer(
                1L,
                new ChangementStatutRequest("user-123", "Séjour terminé")
        );

        assertEquals(StatutReservation.TERMINEE, reponse.statut());

        verify(eventPublisher).publierFinSejour(reservation);
        verify(eventPublisher, never()).publierAnnulation(any());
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
}

