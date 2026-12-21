package tn.esprit.prestations.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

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

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private StatutReservation statut;

    // Relation interne au MS3
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "prestation_id", nullable = false)
    private Prestation prestation;
}