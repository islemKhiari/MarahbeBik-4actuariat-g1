package tn.esprit.avis.avis.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import tn.esprit.avis.avis.entity.Avis;
import tn.esprit.avis.avis.entity.StatutAvis;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface AvisRepository extends JpaRepository<Avis, Long> {
    boolean existsByReservationId(Long reservationId);
    Optional<Avis> findByReservationId(Long reservationId);
    List<Avis> findByMaisonIdAndStatut(Long maisonId, StatutAvis statut);
    List<Avis> findByVoyageurId(String voyageurId);
    List<Avis> findByProprietaireId(String proprietaireId);

    @Query("SELECT AVG(a.note) FROM Avis a WHERE a.maisonId = :maisonId AND a.statut = 'PUBLIE'")
    Double calculerMoyenneNoteMaison(Long maisonId);

    long countByMaisonIdAndStatut(Long maisonId, StatutAvis statut);

    @Query("SELECT a.note, COUNT(a) FROM Avis a WHERE a.maisonId = :maisonId AND a.statut = :statut GROUP BY a.note")
    List<Object[]> compterAvisParNote(@Param("maisonId") Long maisonId, @Param("statut") StatutAvis statut);

    List<Avis> findByStatutAndDateCreationGreaterThanEqualOrderByDateCreationAsc(
            StatutAvis statut, LocalDateTime depuis);

    List<Avis> findByMaisonIdAndStatutAndDateCreationGreaterThanEqualOrderByDateCreationAsc(
            Long maisonId, StatutAvis statut, LocalDateTime depuis);
}
