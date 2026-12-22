package tn.esprit.ms2_reservation.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import tn.esprit.ms2_reservation.dto.PolitiqueAnnulationRequest;
import tn.esprit.ms2_reservation.dto.PolitiqueAnnulationResponse;
import tn.esprit.ms2_reservation.service.PolitiqueAnnulationService;

import java.util.List;

@RestController
@RequestMapping("/api/politiques-annulation")
@RequiredArgsConstructor
@Tag(name = "Politiques d'annulation",
        description = "Gestion des politiques d'annulation applicables aux réservations")
public class PolitiqueAnnulationController {

    private final PolitiqueAnnulationService politiqueService;

    @Operation(summary = "Lister les politiques d'annulation")
    @ApiResponse(responseCode = "200",
            description = "Liste des politiques récupérée")
    @GetMapping
    public List<PolitiqueAnnulationResponse> lister() {
        return politiqueService.lister();
    }

    @Operation(summary = "Afficher une politique d'annulation par ID")
    @ApiResponse(responseCode = "200",
            description = "Politique trouvée")
    @ApiResponse(responseCode = "404",
            description = "Politique introuvable")
    @GetMapping("/{id}")
    public PolitiqueAnnulationResponse trouver(
            @Parameter(description = "Identifiant de la politique", example = "1") @PathVariable Long id) {
        return politiqueService.trouver(id);
    }

    @Operation(summary = "Créer une politique d'annulation")
    @ApiResponse(responseCode = "201",
            description = "Politique créée avec succès")
    @ApiResponse(responseCode = "400",
            description = "Données invalides ou nom de politique déjà utilisé")
    @PostMapping
    public ResponseEntity<PolitiqueAnnulationResponse> creer(@Valid @RequestBody PolitiqueAnnulationRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(politiqueService.creer(request));
    }

    @Operation(summary = "Modifier une politique d'annulation")
    @ApiResponse(responseCode = "200",
            description = "Politique modifiée avec succès")
    @ApiResponse(responseCode = "400",
            description = "Données invalides ou nom de politique déjà utilisé")
    @ApiResponse(responseCode = "404",
            description = "Politique introuvable")
    @PutMapping("/{id}")
    public PolitiqueAnnulationResponse modifier(
            @Parameter(description = "Identifiant de la politique", example = "1") @PathVariable Long id,
            @Valid @RequestBody PolitiqueAnnulationRequest request) {
        return politiqueService.modifier(id, request);
    }

    @Operation(summary = "Supprimer une politique d'annulation",
            description = "Impossible si des réservations l'utilisent : la désactiver à la place")
    @ApiResponse(responseCode = "204",
            description = "Politique supprimée avec succès")
    @ApiResponse(responseCode = "400",
            description = "Politique utilisée par des réservations")
    @ApiResponse(responseCode = "404",
            description = "Politique introuvable")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> supprimer(
            @Parameter(description = "Identifiant de la politique", example = "1") @PathVariable Long id) {
        politiqueService.supprimer(id);
        return ResponseEntity.noContent().build();
    }
}
