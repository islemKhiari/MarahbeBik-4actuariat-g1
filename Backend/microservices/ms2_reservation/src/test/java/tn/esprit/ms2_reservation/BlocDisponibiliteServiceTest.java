package tn.esprit.ms2_reservation;

import tn.esprit.ms2_reservation.service.BlocDisponibiliteService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;
import tn.esprit.ms2_reservation.dto.BlocRequest;
import tn.esprit.ms2_reservation.dto.DisponibiliteResponse;
import tn.esprit.ms2_reservation.entity.BlocDisponibilite;
import tn.esprit.ms2_reservation.exception.RequeteInvalideException;
import tn.esprit.ms2_reservation.exception.RessourceIntrouvableException;
import tn.esprit.ms2_reservation.repository.BlocDisponibiliteRepository;

import java.time.LocalDate;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class BlocDisponibiliteServiceTest {

    @Mock BlocDisponibiliteRepository blocRepository;
    @InjectMocks BlocDisponibiliteService service;

    private final LocalDate debut = LocalDate.of(2027, 2, 1);
    private final LocalDate fin = LocalDate.of(2027, 2, 5);

    @Test
    void disponibiliteTrueQuandAucunChevauchement() {
        when(blocRepository.existeChevauchement(1L, debut, fin)).thenReturn(false);

        DisponibiliteResponse reponse = service.verifierDisponibilite(1L, debut, fin);

        assertTrue(reponse.disponible());
    }

    @Test
    void disponibiliteFalseQuandChevauchement() {
        when(blocRepository.existeChevauchement(1L, debut, fin)).thenReturn(true);

        assertFalse(service.verifierDisponibilite(1L, debut, fin).disponible());
    }

    @Test
    void verifierRefuseUneFinNonPosterieureAuDebut() {
        assertThrows(RequeteInvalideException.class, () -> service.verifierDisponibilite(1L, fin, debut));
        assertThrows(RequeteInvalideException.class, () -> service.verifierDisponibilite(1L, debut, debut));
    }

    @Test
    void creerManuelRefuseSiLaChambreEstDejaOccupee() {
        when(blocRepository.existeChevauchement(1L, debut, fin)).thenReturn(true);

        assertThrows(RequeteInvalideException.class,
                () -> service.creerManuel(new BlocRequest(1L, debut, fin, "Travaux")));
        verify(blocRepository, never()).save(any());
    }

    @Test
    void supprimerManuelRefuseLeBlocDUneReservation() {
        BlocDisponibilite bloc = new BlocDisponibilite();
        bloc.setIdentifiantReservation(7L);
        when(blocRepository.findById(1L)).thenReturn(Optional.of(bloc));

        assertThrows(RequeteInvalideException.class, () -> service.supprimerManuel(1L));
        verify(blocRepository, never()).delete(any());
    }

    @Test
    void supprimerManuelLeveUne404SiLeBlocNExistePas() {
        when(blocRepository.findById(99L)).thenReturn(Optional.empty());

        assertThrows(RessourceIntrouvableException.class, () -> service.supprimerManuel(99L));
    }
}

