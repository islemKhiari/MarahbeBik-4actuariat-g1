package tn.esprit.prestations.dto;

import java.time.LocalDate;

public record SejourCatalogue(Long id, Long hebergementId, LocalDate dateArrivee, LocalDate dateDepart,
                              Integer nombreVoyageurs, long activitesDisponibles) {}
