package tn.esprit.avis.avis.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import tn.esprit.avis.avis.dto.AvisStatistiquesDTO;
import tn.esprit.avis.avis.dto.AvisTendanceDTO;
import tn.esprit.avis.avis.service.AvisStatistiquesService;

import java.util.List;

@RestController
@RequestMapping("/api/avis")
@RequiredArgsConstructor
@Tag(name = "Statistiques des avis")
public class AvisStatistiquesController {
    private final AvisStatistiquesService statistiquesService;

    @GetMapping("/statistiques")
    @PreAuthorize("hasAnyRole('VOYAGEUR','HOTE','ADMIN')")
    @Operation(summary = "Statistiques des avis publiés d'une maison")
    public ResponseEntity<AvisStatistiquesDTO> statistiques(@RequestParam Long produitId) {
        return ResponseEntity.ok(statistiquesService.statistiques(produitId));
    }

    @GetMapping("/tendances")
    @PreAuthorize("hasAnyRole('VOYAGEUR','HOTE','ADMIN')")
    @Operation(summary = "Évolution quotidienne des avis publiés")
    public ResponseEntity<List<AvisTendanceDTO>> tendances(
            @RequestParam(defaultValue = "30j") String periode,
            @RequestParam(required = false) Long produitId) {
        return ResponseEntity.ok(statistiquesService.tendances(periode, produitId));
    }
}
