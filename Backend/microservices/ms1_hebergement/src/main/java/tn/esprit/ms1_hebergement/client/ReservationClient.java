package tn.esprit.ms1_hebergement.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

/** Appel synchrone vers MS2 (nom Eureka : ms2-reservation). */
@FeignClient(name = "ms2-reservation")
public interface ReservationClient {

    @GetMapping("/api/reservations/maison/{maisonId}/actives")
    boolean aReservationsActivesPourMaison(@PathVariable("maisonId") Long maisonId);

    @GetMapping("/api/reservations/chambre/{chambreId}/actives")
    boolean aReservationsActivesPourChambre(@PathVariable("chambreId") Long chambreId);
}
