package tn.esprit.prestations.dto;

import lombok.*;
import java.math.BigDecimal;

import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
public class ReservationPrestationDTO {

    private Long id;
    private Long revision;
    private Integer dureeMinutes;
    private String rendezVous;
    private String photo;
    private java.time.Instant debutUtc;
    private java.time.Instant finUtc;
    private boolean enCours;

    private String voyageurId;

    private Long reservationSejourId;

    private Integer nombrePlaces;

    private LocalDateTime dateReservation;

    private String statut;

    private Long prestationId;
    private String titre;
    private Long hebergementId;
    private LocalDateTime creneau;
    private BigDecimal prixUnitaire;
    private BigDecimal prixTotal;
    private String nomVoyageur;
    private java.util.List<String> participants;
    private BigDecimal tarifModification;
    private boolean modifiable;
    private boolean annulable;
    private boolean terminee;
    private Integer maximumPlaces;
    private LocalDateTime arriveeLe;
    private LocalDateTime limiteAnnulation;
    private LocalDateTime limiteModification;
    private String motifModification;
    private java.util.List<String> invites;
    private java.util.List<tn.esprit.prestations.entity.ReservationPrestation.Changement> historique;
}
