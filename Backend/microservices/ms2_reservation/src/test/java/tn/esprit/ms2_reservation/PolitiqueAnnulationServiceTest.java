package tn.esprit.ms2_reservation;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import tn.esprit.ms2_reservation.dto.PolitiqueAnnulationRequest;
import tn.esprit.ms2_reservation.dto.PolitiqueAnnulationResponse;
import tn.esprit.ms2_reservation.entity.PolitiqueAnnulation;
import tn.esprit.ms2_reservation.exception.RequeteInvalideException;
import tn.esprit.ms2_reservation.repository.PolitiqueAnnulationRepository;
import tn.esprit.ms2_reservation.repository.ReservationRepository;
import tn.esprit.ms2_reservation.service.PolitiqueAnnulationService;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PolitiqueAnnulationServiceTest {

    @Mock
    PolitiqueAnnulationRepository politiqueRepository;

    @Mock
    ReservationRepository reservationRepository;

    @InjectMocks
    PolitiqueAnnulationService service;

    private PolitiqueAnnulation creerPolitique() {
        PolitiqueAnnulation politique = new PolitiqueAnnulation();
        politique.setIdentifiant(1L);
        politique.setNom("Flexible");
        politique.setDelaiGratuitHeures(48);
        politique.setPourcentagePenalite(50);
        politique.setActive(true);
        return politique;
    }

    private PolitiqueAnnulationRequest request(
            String nom,
            Integer delai,
            Integer penalite,
            Boolean active
    ) {
        return new PolitiqueAnnulationRequest(
                nom, delai, penalite, active
        );
    }

    private void preparerPolitiqueUtilisee(PolitiqueAnnulation politique) {
        when(politiqueRepository.findById(1L))
                .thenReturn(Optional.of(politique));

        when(reservationRepository.existsByPolitiqueAnnulationIdentifiant(1L))
                .thenReturn(true);
    }

    @Test
    void modifierPolitiqueUtiliseeRefuseChangementDelai() {
        PolitiqueAnnulation politique = creerPolitique();
        preparerPolitiqueUtilisee(politique);

        assertThrows(
                RequeteInvalideException.class,
                () -> service.modifier(
                        1L,
                        request("Flexible", 24, 50, true)
                )
        );

        assertEquals(48, politique.getDelaiGratuitHeures());
        assertEquals(50, politique.getPourcentagePenalite());

        verify(politiqueRepository, never()).save(any());
    }

    @Test
    void modifierPolitiqueUtiliseeRefuseChangementPenalite() {
        PolitiqueAnnulation politique = creerPolitique();
        preparerPolitiqueUtilisee(politique);

        assertThrows(
                RequeteInvalideException.class,
                () -> service.modifier(
                        1L,
                        request("Flexible", 48, 30, true)
                )
        );

        assertEquals(50, politique.getPourcentagePenalite());

        verify(politiqueRepository, never()).save(any());
    }

    @Test
    void modifierPolitiqueUtiliseeAutoriseChangementNom() {
        PolitiqueAnnulation politique = creerPolitique();
        preparerPolitiqueUtilisee(politique);

        PolitiqueAnnulationResponse response = service.modifier(
                1L,
                request("Flexible Plus", 48, 50, true)
        );

        assertEquals("Flexible Plus", response.nom());
        assertEquals(48, response.delaiGratuitHeures());
        assertEquals(50, response.pourcentagePenalite());

        assertEquals("Flexible Plus", politique.getNom());

        verify(politiqueRepository, never()).save(any());
    }

    @Test
    void modifierPolitiqueUtiliseeAutoriseDesactivation() {
        PolitiqueAnnulation politique = creerPolitique();
        preparerPolitiqueUtilisee(politique);

        PolitiqueAnnulationResponse response = service.modifier(
                1L,
                request("Flexible", 48, 50, false)
        );

        assertFalse(response.active());
        assertFalse(politique.getActive());

        assertEquals(48, politique.getDelaiGratuitHeures());
        assertEquals(50, politique.getPourcentagePenalite());
    }

    @Test
    void modifierPolitiqueNonUtiliseeAutoriseChangementConditions() {
        PolitiqueAnnulation politique = creerPolitique();

        when(politiqueRepository.findById(1L))
                .thenReturn(Optional.of(politique));

        when(reservationRepository.existsByPolitiqueAnnulationIdentifiant(1L))
                .thenReturn(false);

        PolitiqueAnnulationResponse response = service.modifier(
                1L,
                request("Flexible", 24, 30, true)
        );

        assertEquals(24, response.delaiGratuitHeures());
        assertEquals(30, response.pourcentagePenalite());

        assertEquals(24, politique.getDelaiGratuitHeures());
        assertEquals(30, politique.getPourcentagePenalite());
    }
}