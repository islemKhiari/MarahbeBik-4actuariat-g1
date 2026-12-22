package tn.esprit.prestations.entity;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "prestations_verrous")
public class VerrouVoyageur {
    @Id
    private String voyageur;
}
