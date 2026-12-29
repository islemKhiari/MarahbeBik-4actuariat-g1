package tn.esprit.ms1_hebergement.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import tn.esprit.ms1_hebergement.dto.LocalisationResponse;
import tn.esprit.ms1_hebergement.exception.GestionnaireExceptions.Erreur;
import tn.esprit.ms1_hebergement.exception.ServiceExterneException;
import tn.esprit.ms1_hebergement.service.LocalisationService;

import java.time.LocalDateTime;

@RestController
@RequestMapping("/api/maisons/{id}")
@RequiredArgsConstructor
@Tag(name = "Localisation",
        description = "Position de la ville d'une maison, pour la carte")
public class LocalisationController {

    private final LocalisationService localisationService;

    @Operation(summary = "Localiser la ville d'une maison",
            description = "Latitude et longitude du centre de la ville")
    @ApiResponse(responseCode = "200",
            description = "Position trouvée")
    @ApiResponse(responseCode = "404",
            description = "Maison ou ville introuvable")
    @ApiResponse(responseCode = "503",
            description = "Service de localisation indisponible")
    @PreAuthorize("hasAnyRole('VOYAGEUR','HOTE','ADMIN')")
    @GetMapping("/localisation")
    public LocalisationResponse localiser(@PathVariable Long id) {
        return localisationService.localiser(id);
    }

    // Service externe en panne : réponse claire 503 au lieu d'une erreur 500
    @ExceptionHandler(ServiceExterneException.class)
    public ResponseEntity<Erreur> serviceExterne(ServiceExterneException e) {
        return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                .body(new Erreur(503, e.getMessage(), LocalDateTime.now()));
    }
}
