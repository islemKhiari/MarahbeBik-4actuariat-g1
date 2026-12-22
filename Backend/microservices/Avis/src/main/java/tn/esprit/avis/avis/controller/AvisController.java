package tn.esprit.avis.avis.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import tn.esprit.avis.avis.dto.*;
import tn.esprit.avis.avis.entity.StatutAvis;
import tn.esprit.avis.avis.service.IAvisService;

import java.util.List;

@RestController
@RequestMapping("/api/avis")
@RequiredArgsConstructor
@Tag(name = "Avis", description = "Gestion des avis, notes et réponses des propriétaires")
public class AvisController {

    @Autowired
    private org.springframework.core.env.Environment environment;

    private final IAvisService avisService;

    @Operation(summary = "Ajouter un avis")
    @ApiResponse(responseCode = "201", description = "Avis créé avec succès")
    @PreAuthorize("hasRole('VOYAGEUR')")
    @PostMapping
    public ResponseEntity<AvisResponseDTO> creerAvis(@Valid @RequestBody AvisRequestDTO dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(avisService.creerAvis(dto));
    }

    @Operation(summary = "Modifier un avis")
    @ApiResponse(responseCode = "200", description = "Avis modifié avec succès")
    @PreAuthorize("hasRole('VOYAGEUR')")
    @PutMapping("/{id}")
    public ResponseEntity<AvisResponseDTO> modifierAvis(@PathVariable Long id, @Valid @RequestBody AvisUpdateDTO dto) {
        return ResponseEntity.ok(avisService.modifierAvis(id, dto));
    }

    @Operation(summary = "Supprimer un avis")
    @ApiResponse(responseCode = "204", description = "Avis supprimé avec succès")
    @PreAuthorize("hasRole('ADMIN')")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> supprimerAvis(@PathVariable Long id) {
        avisService.supprimerAvis(id);
        return ResponseEntity.noContent().build();
    }

    @Operation(summary = "Afficher un avis par ID")
    @ApiResponse(responseCode = "200", description = "Avis trouvé")
    @PreAuthorize("hasAnyRole('VOYAGEUR','HOTE','ADMIN')")
    @GetMapping("/{id}")
    public ResponseEntity<AvisResponseDTO> getAvisById(@PathVariable Long id) {
        return ResponseEntity.ok(avisService.getAvisById(id));
    }

    @Operation(
            summary = "Afficher le port de l'instance",
            description = "Identifier l'instance sélectionnée par la Gateway")
    @ApiResponse(responseCode = "200", description = "Port de l'instance retourné")
    @PreAuthorize("isAuthenticated()")
    @GetMapping("/port")
    public String getPort() {
        return "Réponse depuis l'instance Avis sur le port : " + environment.getProperty("local.server.port");
    }

    @Operation(summary = "Afficher tous les avis")
    @ApiResponse(responseCode = "200", description = "Liste des avis récupérée")
    @PreAuthorize("hasAnyRole('VOYAGEUR','HOTE','ADMIN')")
    @GetMapping
    public ResponseEntity<List<AvisResponseDTO>> getAllAvis() {
        return ResponseEntity.ok(avisService.getAllAvis());
    }

    @Operation(summary = "Afficher les avis publiés d'une maison")
    @ApiResponse(responseCode = "200", description = "Liste des avis publiés de la maison récupérée")
    @PreAuthorize("hasAnyRole('VOYAGEUR','HOTE','ADMIN')")
    @GetMapping("/maison/{maisonId}")
    public ResponseEntity<List<AvisResponseDTO>> getAvisPubliesParMaison(@PathVariable Long maisonId) {
        return ResponseEntity.ok(avisService.getAvisPubliesParMaison(maisonId));
    }

    @Operation(summary = "Afficher la moyenne des notes d'une maison")
    @ApiResponse(responseCode = "200", description = "Moyenne des notes calculée avec succès")
    @PreAuthorize("hasAnyRole('VOYAGEUR','HOTE','ADMIN')")
    @GetMapping("/maison/{maisonId}/moyenne")
    public ResponseEntity<Double> getMoyenneNoteMaison(@PathVariable Long maisonId) {
        return ResponseEntity.ok(avisService.getMoyenneNoteMaison(maisonId));
    }

    @Operation(summary = "Afficher les avis d'un voyageur")
    @ApiResponse(responseCode = "200", description = "Liste des avis du voyageur récupérée")
    @PreAuthorize("hasAnyRole('VOYAGEUR','ADMIN')")
    @GetMapping("/voyageur/{voyageurId}")
    public ResponseEntity<List<AvisResponseDTO>> getAvisParVoyageur(@PathVariable String voyageurId) {
        return ResponseEntity.ok(avisService.getAvisParVoyageur(voyageurId));
    }

    @Operation(summary = "Afficher les avis d'un propriétaire")
    @ApiResponse(responseCode = "200", description = "Liste des avis du propriétaire récupérée")
    @PreAuthorize("hasAnyRole('HOTE','ADMIN')")
    @GetMapping("/proprietaire/{proprietaireId}")
    public ResponseEntity<List<AvisResponseDTO>> getAvisParProprietaire(@PathVariable String proprietaireId) {
        return ResponseEntity.ok(avisService.getAvisParProprietaire(proprietaireId));
    }

    @Operation(summary = "Changer le statut d'un avis")
    @ApiResponse(responseCode = "200", description = "Statut de l'avis modifié avec succès")
    @PreAuthorize("hasRole('ADMIN')")
    @PatchMapping("/{id}/statut")
    public ResponseEntity<AvisResponseDTO> changerStatutAvis(@PathVariable Long id, @RequestParam StatutAvis statut) {
        return ResponseEntity.ok(avisService.changerStatutAvis(id, statut));
    }

    @Operation(summary = "Répondre à un avis")
    @ApiResponse(responseCode = "200", description = "Réponse du propriétaire ajoutée avec succès")
    @PreAuthorize("hasRole('HOTE')")
    @PutMapping("/{id}/reponse")
    public ResponseEntity<AvisResponseDTO> repondreAvis(@PathVariable Long id, @Valid @RequestBody ReponseRequestDTO dto) {
        return ResponseEntity.ok(avisService.repondreAvis(id, dto));
    }

    @Operation(summary = "Afficher un avis avec les détails des microservices liés")
    @PreAuthorize("hasAnyRole('VOYAGEUR','HOTE','ADMIN')")
    @GetMapping("/{id}/details")
    public ResponseEntity<AvisDetailResponseDTO> getAvisWithDetails(@PathVariable Long id) {
        return ResponseEntity.ok(avisService.getAvisWithDetails(id));
    }
}