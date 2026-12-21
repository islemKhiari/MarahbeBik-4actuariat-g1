package tn.esprit.prestations.feignClient;

import tn.esprit.prestations.dto.MaisonResponse;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

@FeignClient(
        name = "MS1-HEBERGEMENT",
        fallbackFactory = HebergementFallbackFactory.class
)
public interface HebergementClient {

    // Recuperer un hebergement depuis MS1
    @GetMapping("/api/maisons/{id}")
    MaisonResponse findById(@PathVariable("id") Long id);

    // Tester le Round Robin
    @GetMapping("/api/maisons/port")
    String getPort();
}