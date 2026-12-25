package tn.esprit.ms1_hebergement.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import tn.esprit.ms1_hebergement.dto.ChambreRequest;
import tn.esprit.ms1_hebergement.dto.ChambreResponse;
import tn.esprit.ms1_hebergement.service.ChambreService;

import java.util.List;

@RestController
@RequiredArgsConstructor
@Tag(name = "Chambres",
        description = "Gestion des chambres des maisons d'hôtes")
public class ChambreController {

    private final ChambreService chambreService;

    @Operation(summary = "Lister les chambres d'une maison")
    @ApiResponse(responseCode = "200",
            description = "Liste des chambres récupérée")
    @PreAuthorize("hasAnyRole('VOYAGEUR','HOTE','ADMIN')")
    @GetMapping("/api/maisons/{maisonId}/chambres")
    public List<ChambreResponse> listerParMaison(@PathVariable Long maisonId) {
        return chambreService.listerParMaison(maisonId);
    }

    @Operation(summary = "Ajouter une chambre à une maison")
    @ApiResponse(responseCode = "201",
            description = "Chambre créée avec succès")
    @PreAuthorize("hasAnyRole('HOTE','ADMIN')")
    @PostMapping("/api/maisons/{maisonId}/chambres")
    public ResponseEntity<ChambreResponse> creer(@PathVariable Long maisonId,
                                                 @Valid @RequestBody ChambreRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(chambreService.creer(maisonId, request));
    }

    // Sera aussi appelé par MS2 (OpenFeign) : capacité, prix par nuit, suppléments
    @Operation(summary = "Afficher une chambre par ID",
            description = "Retourne la capacité, le prix par nuit et les suppléments (appelé aussi par MS2 via OpenFeign)")
    @ApiResponse(responseCode = "200",
            description = "Chambre trouvée")
    @ApiResponse(responseCode = "404",
            description = "Chambre introuvable")
    @PreAuthorize("hasAnyRole('VOYAGEUR','HOTE','ADMIN')")
    @GetMapping("/api/chambres/{id}")
    public ChambreResponse trouver(@PathVariable Long id) {
        return chambreService.trouver(id);
    }

    @Operation(summary = "Modifier une chambre")
    @ApiResponse(responseCode = "200",
            description = "Chambre modifiée avec succès")
    @ApiResponse(responseCode = "404",
            description = "Chambre introuvable")
    @PreAuthorize("hasAnyRole('HOTE','ADMIN')")
    @PutMapping("/api/chambres/{id}")
    public ChambreResponse modifier(@PathVariable Long id,
                                    @Valid @RequestBody ChambreRequest request) {
        return chambreService.modifier(id, request);
    }

    @Operation(summary = "Supprimer une chambre")
    @ApiResponse(responseCode = "204",
            description = "Chambre supprimée avec succès")
    @ApiResponse(responseCode = "404",
            description = "Chambre introuvable")
    @PreAuthorize("hasAnyRole('HOTE','ADMIN')")
    @DeleteMapping("/api/chambres/{id}")
    public ResponseEntity<Void> supprimer(@PathVariable Long id) {
        chambreService.supprimer(id);
        return ResponseEntity.noContent().build();
    }
}