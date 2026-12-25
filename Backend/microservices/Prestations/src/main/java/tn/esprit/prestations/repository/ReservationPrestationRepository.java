package tn.esprit.prestations.repository;

import tn.esprit.prestations.entity.ReservationPrestation;
import tn.esprit.prestations.entity.StatutReservation;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;
import java.util.Optional;
@Repository
public interface ReservationPrestationRepository
        extends JpaRepository<ReservationPrestation, Long> {
    // Recuperer une reservation avec verrouillage
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT r FROM ReservationPrestation r WHERE r.id = :id")
    Optional<ReservationPrestation> findByIdForUpdate(
            @Param("id") Long id);
    // Vérifier si une prestation possède des réservations
    boolean existsByPrestation_Id(Long prestationId);

    // Rechercher les réservations associées à un séjour
    List<ReservationPrestation> findByReservationSejourId(
            Long reservationSejourId);

    // Rechercher les réservations d'un voyageur
    List<ReservationPrestation> findByVoyageurId(
            String voyageurId);

    // Rechercher les réservations associées à un hébergement (maison)
    List<ReservationPrestation> findByPrestation_HebergementId(
            Long hebergementId);

    // Rechercher les réservations d'une prestation
    List<ReservationPrestation> findByPrestation_Id(
            Long prestationId);

    @Query("select r.voyageurId from ReservationPrestation r where r.id = :id")
    Optional<String> titulaire(@Param("id") Long id);

    List<ReservationPrestation> findByVoyageurIdAndStatut(String voyageurId, StatutReservation statut);
}
