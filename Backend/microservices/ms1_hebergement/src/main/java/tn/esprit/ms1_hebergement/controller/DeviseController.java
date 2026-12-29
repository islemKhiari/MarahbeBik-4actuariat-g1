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
import tn.esprit.ms1_hebergement.dto.PrixConvertiResponse;
import tn.esprit.ms1_hebergement.exception.GestionnaireExceptions.Erreur;
import tn.esprit.ms1_hebergement.exception.ServiceExterneException;
import tn.esprit.ms1_hebergement.service.DeviseService;

import java.time.LocalDateTime;

@RestController
@RequestMapping("/api/chambres/{id}")
@RequiredArgsConstructor
@Tag(name = "Devises",
        description = "Conversion des prix avec l'API externe Frankfurter")
public class DeviseController {

    private final DeviseService deviseService;

    @Operation(summary = "Convertir le prix d'une chambre",
            description = "Prix par nuit converti du dinar vers EUR, USD ou GBP (indicatif)")
    @ApiResponse(responseCode = "200",
            description = "Prix converti")
    @ApiResponse(responseCode = "400",
            description = "Devise non gérée (EUR, USD ou GBP)")
    @ApiResponse(responseCode = "404",
            description = "Chambre introuvable")
    @ApiResponse(responseCode = "503",
            description = "Service de change indisponible")
    @PreAuthorize("hasAnyRole('VOYAGEUR','HOTE','ADMIN')")
    @GetMapping("/prix")
    public PrixConvertiResponse prix(
            @PathVariable Long id,
            @Parameter(description = "EUR, USD ou GBP", example = "EUR")
            @RequestParam(defaultValue = "EUR") String devise) {
        return deviseService.convertirPrix(id, devise);
    }

    // Frankfurter en panne : réponse claire 503 au lieu d'une erreur 500
    @ExceptionHandler(ServiceExterneException.class)
    public ResponseEntity<Erreur> serviceExterne(ServiceExterneException e) {
        return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                .body(new Erreur(503, e.getMessage(), LocalDateTime.now()));
    }
}
