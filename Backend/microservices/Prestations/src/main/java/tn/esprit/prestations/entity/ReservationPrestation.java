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
    @Column(name = "duree_minutes")
    private Integer dureeMinutes;
    // La ligne est verrouillée avant toute modification. Les anciennes lignes commencent à zéro.
    private Long revision;

    public long revisionActuelle() { return revision == null ? 0 : revision; }

    @Column(name = "prix_unitaire", precision = 19, scale = 2)
    private BigDecimal prixUnitaire;

    private String nomVoyageur;
    @Column(name = "code_entree", length = 20, unique = true)
    private String codeEntree;
    @Column(name = "arrivee_le")
    private LocalDateTime arriveeLe;

    @Column(name = "delai_modification_minutes")
    private Long delaiModificationMinutes;
    @Column(name = "delai_annulation_minutes")
    private Long delaiAnnulationMinutes;
    @Column(name = "delai_annulation_mois")
    private Integer delaiAnnulationMois;

    @Convert(converter = ListesReservation.Invites.class)
    @Column(name = "invites_json", columnDefinition = "LONGTEXT")
    private java.util.List<String> invites = new java.util.ArrayList<>();

    @Convert(converter = ListesReservation.Historique.class)
    @Column(name = "historique_json", columnDefinition = "LONGTEXT")
    private java.util.List<Changement> historique = new java.util.ArrayList<>();

    public record Changement(LocalDateTime instantAction, String action, LocalDateTime horaire,
                              Integer places, Integer externes, BigDecimal montant) implements java.io.Serializable {}

    public void tracer(String action, LocalDateTime instant) {
        var total = prixUnitaire == null ? null : prixUnitaire.multiply(BigDecimal.valueOf(nombrePlaces));
        historique.add(new Changement(instant, action, debut(), nombrePlaces, invites.size(), total));
    }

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
