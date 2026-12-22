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

    // Une valeur nulle désigne une offre antérieure à l'ajout de ce champ.
    private Boolean active;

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
    @OneToMany(mappedBy = "prestation", fetch = FetchType.LAZY)
    private List<ReservationPrestation> reservations = new ArrayList<>();
}
