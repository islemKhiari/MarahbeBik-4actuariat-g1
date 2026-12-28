package tn.esprit.prestations.repository;

import tn.esprit.prestations.entity.Prestation;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.List;
@Repository
public interface PrestationRepository
        extends JpaRepository<Prestation, Long> {
    List<Prestation> findByHebergementId(Long hebergementId);
    List<Prestation> findByHebergementIdIn(List<Long> hebergementIds);
    // Recuperer une prestation avec verrouillage
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT p FROM Prestation p WHERE p.id = :id")
    Optional<Prestation> findByIdForUpdate(
            @Param("id") Long id);
}
