package tn.esprit.ms1_hebergement.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import tn.esprit.ms1_hebergement.dto.MeteoResponse;
import tn.esprit.ms1_hebergement.exception.GestionnaireExceptions.Erreur;
import tn.esprit.ms1_hebergement.exception.ServiceExterneException;
import tn.esprit.ms1_hebergement.service.MeteoService;

import java.time.LocalDateTime;

@RestController
@RequestMapping("/api/maisons/{id}")
@RequiredArgsConstructor
@Tag(name = "Météo",
        description = "Données de l'API externe Open-Meteo pour une maison")
public class MeteoController {

    private final MeteoService meteoService;

    @Operation(summary = "Prévisions météo pour une maison")
    @ApiResponse(responseCode = "200",
            description = "Prévisions récupérées")
    @ApiResponse(responseCode = "400",
            description = "Nombre de jours invalide (1 à 16)")
    @ApiResponse(responseCode = "404",
            description = "Maison ou ville introuvable")
    @ApiResponse(responseCode = "503",
            description = "Service météo indisponible")
    @PreAuthorize("hasAnyRole('VOYAGEUR','HOTE','ADMIN')")
    @GetMapping("/meteo")
    public MeteoResponse meteo(
            @PathVariable Long id,
            @Parameter(description = "Nombre de jours (1 à 16)", example = "7")
            @RequestParam(defaultValue = "7") int jours) {
        return meteoService.meteo(id, jours);
    }

    // Open-Meteo en panne : réponse claire 503 au lieu d'une erreur 500
    @ExceptionHandler(ServiceExterneException.class)
    public ResponseEntity<Erreur> serviceExterne(ServiceExterneException e) {
        return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                .body(new Erreur(503, e.getMessage(), LocalDateTime.now()));
    }
}
