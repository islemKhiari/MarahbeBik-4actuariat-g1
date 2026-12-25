package tn.esprit.ms2_reservation.repository;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import tn.esprit.ms2_reservation.entity.Reservation;
import tn.esprit.ms2_reservation.entity.StatutReservation;

import java.util.List;
import java.util.Optional;

public interface ReservationRepository extends JpaRepository<Reservation, Long> {

    List<Reservation> findByIdentifiantVoyageur(String identifiantVoyageur);

    List<Reservation> findByIdentifiantHote(String identifiantHote);

    List<Reservation> findByIdentifiantHebergement(Long identifiantHebergement);

    List<Reservation> findByIdentifiantChambre(Long identifiantChambre);

    boolean existsByIdentifiantHebergementAndStatut(Long identifiantHebergement, StatutReservation statut);

    boolean existsByIdentifiantChambreAndStatut(Long identifiantChambre, StatutReservation statut);

    boolean existsByPolitiqueAnnulationIdentifiant(Long politiqueId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT r FROM Reservation r WHERE r.identifiant = :id")
    Optional<Reservation> trouverParIdAvecVerrou(@Param("id") Long id);
}