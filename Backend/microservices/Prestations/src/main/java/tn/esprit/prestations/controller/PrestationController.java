
package tn.esprit.prestations.controller;

import jakarta.servlet.http.HttpServletRequest;
import tn.esprit.prestations.dto.PrestationDTO;
import tn.esprit.prestations.service.PrestationService;

import io.swagger.v3.oas.annotations.tags.Tag;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;

import lombok.AllArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/prestations")
@CrossOrigin(origins = "*")
@AllArgsConstructor
@Tag(name = "Prestations",
        description = "Gestion des prestations touristiques")
public class PrestationController {

    private final PrestationService prestationService;

    // Ajouter une prestation
    @Operation(summary = "Ajouter une prestation")
    @ApiResponse(responseCode = "201",
            description = "Prestation créée avec succès")
    @PostMapping
    public ResponseEntity<PrestationDTO> ajouter(
            @RequestBody PrestationDTO dto) {

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(prestationService.ajouterPrestation(dto));
    }

    // Afficher toutes les prestations
    @Operation(summary = "Afficher toutes les prestations")
    @ApiResponse(responseCode = "200",
            description = "Liste des prestations récupérée")
    @GetMapping
    public ResponseEntity<List<PrestationDTO>> afficherToutes() {

        return ResponseEntity.ok(
                prestationService.afficherPrestations());
    }

    // Afficher une prestation par ID
    @Operation(summary = "Afficher une prestation par ID")
    @ApiResponse(responseCode = "200",
            description = "Prestation trouvée")
    @GetMapping("/{id}")
    public ResponseEntity<PrestationDTO> afficherParId(
            @PathVariable Long id) {

        return ResponseEntity.ok(
                prestationService.afficherPrestationParId(id));
    }

    // Tester le Load Balancing
    @Operation(
            summary = "Afficher le port de l'instance",
            description = "Identifier l'instance sélectionnée par la Gateway")
    @ApiResponse(responseCode = "200",
            description = "Port de l'instance retourné")
    @GetMapping("/port")
    public String getPort(HttpServletRequest request) {
        return "Réponse depuis Prestations - Port : "
                + request.getLocalPort();
    }

    // Modifier une prestation
    @Operation(summary = "Modifier une prestation")
    @ApiResponse(responseCode = "200",
            description = "Prestation modifiée avec succès")
    @PutMapping("/{id}")
    public ResponseEntity<PrestationDTO> modifier(
            @PathVariable Long id,
            @RequestBody PrestationDTO dto) {

        return ResponseEntity.ok(
                prestationService.modifierPrestation(id, dto));
    }

    // Supprimer une prestation
    @Operation(summary = "Supprimer une prestation")
    @ApiResponse(responseCode = "204",
            description = "Prestation supprimée avec succès")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> supprimer(@PathVariable Long id) {

        prestationService.supprimerPrestation(id);

        return ResponseEntity.noContent().build();
    }
}
