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

    // Vérifier si une réservation active existe déjà
    boolean existsByReservationSejourIdAndPrestation_IdAndStatutNot(
            Long reservationSejourId,
            Long prestationId,
            StatutReservation statut);

    // Vérifier les doublons lors d'une modification
    boolean existsByReservationSejourIdAndPrestation_IdAndStatutNotAndIdNot(
            Long reservationSejourId,
            Long prestationId,
            StatutReservation statut,
            Long reservationId);

    // Calculer le nombre total de places réservées
    @Query("""
            SELECT COALESCE(SUM(r.nombrePlaces), 0)
            FROM ReservationPrestation r
            WHERE r.prestation.id = :prestationId
            AND r.statut <> :statutExclu
            """)
    Long sumPlacesReservees(
            @Param("prestationId") Long prestationId,
            @Param("statutExclu") StatutReservation statutExclu);

    // Calculer les places réservées en excluant
    // la réservation en cours de modification
    @Query("""
            SELECT COALESCE(SUM(r.nombrePlaces), 0)
            FROM ReservationPrestation r
            WHERE r.prestation.id = :prestationId
            AND r.statut <> :statutExclu
            AND r.id <> :reservationId
            """)
    Long sumPlacesReserveesSansReservation(
            @Param("prestationId") Long prestationId,
            @Param("statutExclu") StatutReservation statutExclu,
            @Param("reservationId") Long reservationId);
}