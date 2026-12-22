package tn.esprit.prestations.repository;

import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;
import tn.esprit.prestations.entity.VerrouVoyageur;

public interface VerrouVoyageurRepository extends Repository<VerrouVoyageur, String> {
    // MySQL conserve le verrou exclusif jusqu'au commit, même avec plusieurs instances MS3.
    @Modifying
    @Query(value = "INSERT INTO prestations_verrous (voyageur) VALUES (:nom) " +
            "ON DUPLICATE KEY UPDATE voyageur = :nom", nativeQuery = true)
    void verrouiller(@Param("nom") String nom);
}
