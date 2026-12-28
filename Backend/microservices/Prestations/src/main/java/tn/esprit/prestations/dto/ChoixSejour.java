package tn.esprit.prestations.dto;

import java.time.LocalDate;
import java.util.List;

public record ChoixSejour(Long id, Long hebergementId, LocalDate dateArrivee, LocalDate dateDepart,
                          Integer nombreVoyageurs, List<String> voyageurs, String statut, String motif, List<CreneauDTO> creneaux, int maxInvites) {}
