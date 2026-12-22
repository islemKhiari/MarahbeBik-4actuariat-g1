package tn.esprit.prestations.feignClient;

import tn.esprit.prestations.dto.ReservationResponse;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

@FeignClient(
        name = "MS2-RESERVATION",
        fallbackFactory = ReservationFallbackFactory.class
)
public interface ReservationClient {

    @GetMapping("/api/reservations")
    java.util.List<ReservationResponse> lister();

    @GetMapping("/api/reservations/{id}")
    ReservationResponse findById(
            @PathVariable("id") Long id);
}
