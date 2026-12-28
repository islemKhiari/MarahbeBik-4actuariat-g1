package tn.esprit.prestations.dto;

import java.time.LocalDateTime;

public record CreneauDTO(LocalDateTime date, int placesRestantes, String motif,
                         LocalDateTime limiteAnnulation, LocalDateTime limiteModification) {}
