package tn.esprit.avis.avis.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import tn.esprit.avis.avis.dto.MaisonResponseDTO;

@FeignClient(name = "ms1-hebergement") // mets le nom exact de spring.application.name de ms1_hebergement
public interface HebergementClient {

    @GetMapping("/api/maisons/{id}")   // mets l'URL exacte de MaisonController dans ms1_hebergement
    MaisonResponseDTO getMaisonById(@PathVariable("id") Long id);
}