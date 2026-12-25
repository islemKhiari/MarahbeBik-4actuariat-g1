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
import tn.esprit.ms1_hebergement.dto.EquipementRequest;
import tn.esprit.ms1_hebergement.dto.EquipementResponse;
import tn.esprit.ms1_hebergement.service.EquipementService;

import java.util.List;

@RestController
@RequestMapping("/api/equipements")
@RequiredArgsConstructor
@Tag(name = "Équipements",
        description = "Gestion des équipements des maisons d'hôtes")
public class EquipementController {

    private final EquipementService equipementService;

    @Operation(summary = "Lister tous les équipements")
    @ApiResponse(responseCode = "200",
            description = "Liste des équipements récupérée")
    @PreAuthorize("hasAnyRole('VOYAGEUR','HOTE','ADMIN')")
    @GetMapping
    public List<EquipementResponse> lister() {
        return equipementService.lister();
    }

    @Operation(summary = "Afficher un équipement par ID")
    @ApiResponse(responseCode = "200",
            description = "Équipement trouvé")
    @ApiResponse(responseCode = "404",
            description = "Équipement introuvable")
    @PreAuthorize("hasAnyRole('VOYAGEUR','HOTE','ADMIN')")
    @GetMapping("/{id}")
    public EquipementResponse trouver(@PathVariable Long id) {
        return equipementService.trouver(id);
    }

    @Operation(summary = "Ajouter un équipement")
    @ApiResponse(responseCode = "201",
            description = "Équipement créé avec succès")
    @ApiResponse(responseCode = "400",
            description = "Données invalides")
    @PreAuthorize("hasAnyRole('HOTE','ADMIN')")
    @PostMapping
    public ResponseEntity<EquipementResponse> creer(@Valid @RequestBody EquipementRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(equipementService.creer(request));
    }

    @Operation(summary = "Modifier un équipement")
    @ApiResponse(responseCode = "200",
            description = "Équipement modifié avec succès")
    @ApiResponse(responseCode = "400",
            description = "Données invalides")
    @ApiResponse(responseCode = "404",
            description = "Équipement introuvable")
    @PreAuthorize("hasAnyRole('HOTE','ADMIN')")
    @PutMapping("/{id}")
    public EquipementResponse modifier(@PathVariable Long id,
                                       @Valid @RequestBody EquipementRequest request) {
        return equipementService.modifier(id, request);
    }

    @Operation(summary = "Supprimer un équipement")
    @ApiResponse(responseCode = "204",
            description = "Équipement supprimé avec succès")
    @ApiResponse(responseCode = "404",
            description = "Équipement introuvable")
    @PreAuthorize("hasAnyRole('HOTE','ADMIN')")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> supprimer(@PathVariable Long id) {
        equipementService.supprimer(id);
        return ResponseEntity.noContent().build();
    }
}