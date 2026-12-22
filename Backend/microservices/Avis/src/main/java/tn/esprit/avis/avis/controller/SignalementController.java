package tn.esprit.avis.avis.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import tn.esprit.avis.avis.dto.SignalementRequestDTO;
import tn.esprit.avis.avis.dto.SignalementResponseDTO;
import tn.esprit.avis.avis.entity.StatutSignalement;
import tn.esprit.avis.avis.service.ISignalementService;

import java.util.List;

@RestController
@RequestMapping("/api/avis/signalements")
@RequiredArgsConstructor
@Tag(name = "Signalements", description = "Gestion des signalements et de la modération des avis")
public class SignalementController {

    private final ISignalementService signalementService;

    @Operation(summary = "Signaler un avis")
    @ApiResponse(responseCode = "201", description = "Signalement créé avec succès")
    @PreAuthorize("hasAnyRole('VOYAGEUR','HOTE')")
    @PostMapping("/avis/{avisId}")
    public ResponseEntity<SignalementResponseDTO> signalerAvis(
            @PathVariable Long avisId,
            @Valid @RequestBody SignalementRequestDTO dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(signalementService.signalerAvis(avisId, dto));
    }

    @Operation(summary = "Afficher tous les signalements")
    @ApiResponse(responseCode = "200", description = "Liste des signalements récupérée")
    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping
    public ResponseEntity<List<SignalementResponseDTO>> getAllSignalements() {
        return ResponseEntity.ok(signalementService.getAllSignalements());
    }

    @Operation(summary = "Afficher les signalements d'un avis")
    @ApiResponse(responseCode = "200", description = "Liste des signalements de l'avis récupérée")
    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/avis/{avisId}")
    public ResponseEntity<List<SignalementResponseDTO>> getSignalementsParAvis(@PathVariable Long avisId) {
        return ResponseEntity.ok(signalementService.getSignalementsParAvis(avisId));
    }

    @Operation(summary = "Afficher les signalements par statut")
    @ApiResponse(responseCode = "200", description = "Liste des signalements filtrée par statut")
    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/statut")
    public ResponseEntity<List<SignalementResponseDTO>> getSignalementsParStatut(
            @RequestParam(defaultValue = "EN_ATTENTE") StatutSignalement statut) {
        return ResponseEntity.ok(signalementService.getSignalementsParStatut(statut));
    }

    @Operation(summary = "Traiter un signalement")
    @ApiResponse(responseCode = "200", description = "Signalement traité avec succès")
    @PreAuthorize("hasRole('ADMIN')")
    @PatchMapping("/{signalementId}/traiter")
    public ResponseEntity<SignalementResponseDTO> traiterSignalement(
            @PathVariable Long signalementId,
            @RequestParam StatutSignalement statut) {
        return ResponseEntity.ok(signalementService.traiterSignalement(signalementId, statut));
    }

    @Operation(summary = "Supprimer un signalement")
    @ApiResponse(responseCode = "204", description = "Signalement supprimé avec succès")
    @PreAuthorize("hasRole('ADMIN')")
    @DeleteMapping("/{signalementId}")
    public ResponseEntity<Void> supprimerSignalement(@PathVariable Long signalementId) {
        signalementService.supprimerSignalement(signalementId);
        return ResponseEntity.noContent().build();
    }
}