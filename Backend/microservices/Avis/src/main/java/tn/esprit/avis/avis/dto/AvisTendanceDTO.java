package tn.esprit.avis.avis.dto;

import lombok.Builder;
import lombok.Data;

import java.time.LocalDate;

@Data
@Builder
public class AvisTendanceDTO {
    private LocalDate date;
    private long nombreAvis;
    private double moyenne;
}
