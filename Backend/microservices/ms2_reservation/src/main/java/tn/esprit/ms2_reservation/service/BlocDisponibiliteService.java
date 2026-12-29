package tn.esprit.ms2_reservation.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tn.esprit.ms2_reservation.dto.BlocRequest;
import tn.esprit.ms2_reservation.dto.BlocResponse;
import tn.esprit.ms2_reservation.dto.DisponibiliteResponse;
import tn.esprit.ms2_reservation.dto.JourCalendrierResponse;
import tn.esprit.ms2_reservation.entity.BlocDisponibilite;
import tn.esprit.ms2_reservation.exception.RequeteInvalideException;
import tn.esprit.ms2_reservation.exception.RessourceIntrouvableException;
import tn.esprit.ms2_reservation.mapper.Mapper;
import tn.esprit.ms2_reservation.repository.BlocDisponibiliteRepository;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class BlocDisponibiliteService {

    private final BlocDisponibiliteRepository blocRepository;

    @Transactional(readOnly = true)
    public List<BlocResponse> listerParChambre(Long chambreId) {
        return blocRepository.findByIdentifiantChambreOrderByDateDebut(chambreId).stream()
                .map(Mapper::toBlocResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public DisponibiliteResponse verifierDisponibilite(Long chambreId, LocalDate arrivee, LocalDate depart) {
        verifierPeriode(arrivee, depart);
        boolean disponible = estDisponible(chambreId, arrivee, depart);
        return new DisponibiliteResponse(chambreId, arrivee, depart, disponible);
    }
    public void verrouillerChambre(Long chambreId) {
        blocRepository.verrouillerChambre(chambreId);
    }

    // Blocage manuel par l'hôte (maintenance, indisponibilité...)
    public BlocResponse creerManuel(BlocRequest request) {
        verifierPeriode(request.dateDebut(), request.dateFin());
        verrouillerChambre(request.identifiantChambre());   // ajout
        if (!estDisponible(request.identifiantChambre(), request.dateDebut(), request.dateFin())) {
            throw new RequeteInvalideException("La chambre est déjà occupée sur cette période");
        }
        BlocDisponibilite bloc = Mapper.toEntity(request);
        return Mapper.toBlocResponse(blocRepository.save(bloc));
    }

    // Seuls les blocs manuels se suppriment ici ; ceux d'une réservation disparaissent avec son annulation
    public void supprimerManuel(Long id) {
        BlocDisponibilite bloc = blocRepository.findById(id)
                .orElseThrow(() -> new RessourceIntrouvableException("Bloc introuvable : " + id));
        if (bloc.getIdentifiantReservation() != null) {
            throw new RequeteInvalideException("Ce bloc appartient à la réservation "
                    + bloc.getIdentifiantReservation() + " : annulez la réservation");
        }
        blocRepository.delete(bloc);
    }

    // Calendrier journalier d'une chambre sur [debut, fin[ : chaque jour est LIBRE, RESERVE ou BLOQUE
    @Transactional(readOnly = true)
    public List<JourCalendrierResponse> calendrier(Long chambreId, LocalDate debut, LocalDate fin) {
        verifierPeriode(debut, fin);
        List<BlocDisponibilite> blocs = blocRepository
                .findByIdentifiantChambreOrderByDateDebut(chambreId).stream()
                .filter(b -> b.getDateDebut().isBefore(fin) && b.getDateFin().isAfter(debut))
                .toList();
        List<JourCalendrierResponse> jours = new ArrayList<>();
        for (LocalDate jour = debut; jour.isBefore(fin); jour = jour.plusDays(1)) {
            final LocalDate jourCourant = jour;
            BlocDisponibilite bloc = blocs.stream()
                    .filter(b -> !jourCourant.isBefore(b.getDateDebut()) && jourCourant.isBefore(b.getDateFin()))
                    .findFirst()
                    .orElse(null);
            if (bloc == null) {
                jours.add(new JourCalendrierResponse(jour, "LIBRE", null, null));
            } else if (BlocDisponibilite.MOTIF_RESERVATION.equals(bloc.getMotif())) {
                jours.add(new JourCalendrierResponse(jour, "RESERVE",
                        bloc.getIdentifiantReservation(), bloc.getMotif()));
            } else {
                jours.add(new JourCalendrierResponse(jour, "BLOQUE", null, bloc.getMotif()));
            }
        }
        return jours;
    }

    public boolean estDisponible(Long chambreId, LocalDate arrivee, LocalDate depart) {
        return !blocRepository.existeChevauchement(chambreId, arrivee, depart);
    }

    // Bloc créé en même temps qu'une réservation
    public void bloquerPourReservation(Long chambreId, Long reservationId, LocalDate arrivee, LocalDate depart) {
        BlocDisponibilite bloc = new BlocDisponibilite();
        bloc.setIdentifiantChambre(chambreId);
        bloc.setIdentifiantReservation(reservationId);
        bloc.setDateDebut(arrivee);
        bloc.setDateFin(depart);
        bloc.setMotif(BlocDisponibilite.MOTIF_RESERVATION);
        blocRepository.save(bloc);
    }

    public void libererPourReservation(Long reservationId) {
        blocRepository.findByIdentifiantReservation(reservationId).ifPresent(blocRepository::delete);
    }

    private void verifierPeriode(LocalDate debut, LocalDate fin) {
        if (!fin.isAfter(debut)) {
            throw new RequeteInvalideException("La date de fin doit être après la date de début");
        }
    }
}
