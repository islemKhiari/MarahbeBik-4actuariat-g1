package tn.esprit.prestations.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.HashSet;
import java.util.stream.Stream;

@Entity
@Table(name = "prestations")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class Prestation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String titre;

    @Column(length = 1000)
    private String description;

    @Column(nullable = false)
    private BigDecimal prix;

    private LocalDateTime date;

    @Column(name = "duree_minutes")
    private Integer dureeMinutes;

    @Column(length = 12)
    private String environnement;

    @Column(name = "alertes_meteo", columnDefinition = "TEXT")
    private String alertesMeteo;
    @Column(name = "rendez_vous")
    private String rendezVous;
    @Column(length = 600)
    private String inclus;
    @Column(name = "a_prevoir", length = 600)
    private String aPrevoir;
    // Une adresse validée par ligne, dans l’ordre de la galerie.
    @Column(name = "photos_urls", columnDefinition = "TEXT")
    private String photosUrls;

    // Une valeur nulle désigne une offre antérieure à l'ajout de ce champ.
    private Boolean active;
    @Column(name = "motif_suspension", length = 300)
    private String motifSuspension;

    // null conserve la capacité comme seule borne pour les anciennes offres.
    @Column(name = "max_invites")
    private Integer maxInvites;
    @Column(name = "delai_modification_minutes")
    private Long delaiModificationMinutes;
    @Column(name = "delai_annulation_minutes")
    private Long delaiAnnulationMinutes;
    @Column(name = "delai_annulation_mois")
    private Integer delaiAnnulationMois;

    @org.hibernate.annotations.BatchSize(size = 32)
    @ElementCollection
    @CollectionTable(name = "prestations_horaires", joinColumns = @JoinColumn(name = "prestation_id"))
    @Column(name = "debut", nullable = false)
    private Set<LocalDateTime> autresHoraires = new HashSet<>();

    public List<LocalDateTime> horaires() {
        return Stream.concat(Stream.ofNullable(date), autresHoraires.stream()).distinct().sorted().toList();
    }

    @Column(name = "capacite_max")
    private Integer capaciteMax;


    @Column(name = "hebergement_id", nullable = false)
    private Long hebergementId;

    @Enumerated(EnumType.STRING)
    private CategoriePrestation categorie;

    // Relation interne au MS3 (1 vers 0..*)
    @org.hibernate.annotations.BatchSize(size = 32)
    @OneToMany(mappedBy = "prestation", fetch = FetchType.LAZY)
    private List<ReservationPrestation> reservations = new ArrayList<>();
}
