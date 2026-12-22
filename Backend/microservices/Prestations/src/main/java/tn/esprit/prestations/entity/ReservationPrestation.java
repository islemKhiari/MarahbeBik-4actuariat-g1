package tn.esprit.prestations.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;
import java.math.BigDecimal;

@Entity
@Table(name = "reservations_prestations")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class ReservationPrestation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // Reference logique vers le voyageur
    @Column(name = "voyageur_id", nullable = false)
    private String voyageurId;

    // Reference logique vers la reservation de sejour dans MS2
    @Column(name = "reservation_sejour_id", nullable = false)
    private Long reservationSejourId;

    @Column(name = "nombre_places", nullable = false)
    private Integer nombrePlaces;

    @Column(name = "date_reservation", nullable = false)
    private LocalDateTime dateReservation;

    private LocalDateTime creneau;

    @Column(name = "prix_unitaire", precision = 19, scale = 2)
    private BigDecimal prixUnitaire;

    private String nomVoyageur;

    @ElementCollection
    @CollectionTable(name = "prestations_participants", joinColumns = @JoinColumn(name = "reservation_id"))
    @Column(name = "nom", nullable = false)
    private java.util.Set<String> participants = new java.util.LinkedHashSet<>();

    public LocalDateTime debut() {
        return creneau != null ? creneau : prestation.getDate();
    }

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private StatutReservation statut;

    // Relation interne au MS3
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "prestation_id", nullable = false)
    private Prestation prestation;
}
