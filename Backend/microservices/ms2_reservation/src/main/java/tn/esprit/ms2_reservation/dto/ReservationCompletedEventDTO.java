package tn.esprit.ms2_reservation.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDate;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ReservationCompletedEventDTO {
    private Long reservationId;
    private String voyageurId;
    private Long maisonId;
    private LocalDate dateFinSejour;
}