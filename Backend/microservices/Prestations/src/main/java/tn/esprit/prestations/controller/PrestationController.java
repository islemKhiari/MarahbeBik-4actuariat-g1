package tn.esprit.prestations.controller;

import jakarta.servlet.http.HttpServletRequest;

import tn.esprit.prestations.dto.PrestationDTO;
import tn.esprit.prestations.dto.OffreHote;
import tn.esprit.prestations.dto.MaisonResponse;
import tn.esprit.prestations.dto.PrestationDetailResponse;
import tn.esprit.prestations.service.PrestationService;
import tn.esprit.prestations.feignClient.HebergementClient;

import io.swagger.v3.oas.annotations.tags.Tag;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;

import lombok.AllArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/prestations")
@AllArgsConstructor
@Tag(name = "Prestations",
        description = "Gestion des prestations touristiques")
public class PrestationController {

    private final PrestationService prestationService;
    private final HebergementClient hebergementClient;

    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping("/{id}/alerte-meteo")
    public PrestationDTO alerteMeteo(@PathVariable Long id, @RequestBody Alerte demande) {
        return prestationService.prevenir(id, demande.date());
    }
    public record Alerte(java.time.LocalDateTime date) {}

    // Communication synchrone avec MS1 via OpenFeign
    @PreAuthorize("hasRole('HOTE')")
    @GetMapping("/hote/{maisonId}")
    public List<OffreHote> tableauHote(@PathVariable Long maisonId) {
        return prestationService.tableauHote(maisonId);
    }

    @PreAuthorize("hasRole('HOTE')")
    @PatchMapping("/{id}/activation")
    public PrestationDTO activer(@PathVariable Long id, @RequestParam boolean active) {
        return prestationService.activer(id, active);
    }

    @Operation(
            summary = "Recuperer un hebergement via OpenFeign",
            description = "Communication synchrone entre MS3 et MS1"
    )
    @ApiResponse(
            responseCode = "200",
            description = "Hebergement recupere avec succes"
    )
    @PreAuthorize("hasAnyRole('VOYAGEUR','HOTE','ADMIN')")
    @GetMapping("/hebergement/{id}")
    public MaisonResponse getHebergement(
            @PathVariable("id") Long id) {

        return hebergementClient.findById(id);
    }

    // Ajouter une prestation
    @Operation(summary = "Ajouter une prestation")
    @ApiResponse(
            responseCode = "201",
            description = "Prestation creee avec succes"
    )
    @PreAuthorize("hasRole('HOTE')")
    @PostMapping
    public ResponseEntity<PrestationDTO> ajouter(
            @RequestBody PrestationDTO dto) {

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(prestationService.ajouterPrestation(dto));
    }

    // Afficher toutes les prestations
    @Operation(summary = "Afficher toutes les prestations")
    @ApiResponse(
            responseCode = "200",
            description = "Liste des prestations recuperee"
    )
    @PreAuthorize("hasAnyRole('VOYAGEUR','HOTE','ADMIN')")
    @GetMapping
    public ResponseEntity<List<PrestationDTO>> afficherToutes() {

        return ResponseEntity.ok(
                prestationService.afficherPrestations());
    }

    // Afficher une prestation par ID
    @Operation(summary = "Afficher une prestation par ID")
    @ApiResponse(
            responseCode = "200",
            description = "Prestation trouvee"
    )
    @PreAuthorize("hasAnyRole('VOYAGEUR','HOTE','ADMIN')")
    @GetMapping("/{id}")
    public ResponseEntity<PrestationDTO> afficherParId(
            @PathVariable("id") Long id) {

        return ResponseEntity.ok(
                prestationService.afficherPrestationParId(id));
    }

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/supervision")
    public List<PrestationDTO> supervision() { return prestationService.supervision(); }

    public record Decision(Boolean suspendre, String motif) {}

    @PreAuthorize("hasRole('ADMIN')")
    @PatchMapping("/{id}/moderation")
    public PrestationDTO moderer(@PathVariable Long id, @RequestBody Decision decision) {
        if (decision.suspendre() == null) throw new IllegalArgumentException("Décision obligatoire.");
        return prestationService.moderer(id, decision.suspendre(), decision.motif());
    }

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/port")
    public String getPort(HttpServletRequest request) {

        return "Reponse depuis Prestations - Port : "
                + request.getLocalPort();
    }

    // Round Robin MS3 vers MS1 via OpenFeign
    @Operation(
            summary = "Tester le Round Robin via OpenFeign",
            description = "Identifier l'instance MS1 selectionnee par le LoadBalancer"
    )
    @ApiResponse(
            responseCode = "200",
            description = "Port de l'instance MS1 retourne"
    )
    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/test-loadbalancer")
    public String testerLoadBalancer() {

        return hebergementClient.getPort();
    }

    // Modifier une prestation
    @Operation(summary = "Modifier une prestation")
    @ApiResponse(
            responseCode = "200",
            description = "Prestation modifiee avec succes"
    )
    @PreAuthorize("hasRole('HOTE')")
    @PutMapping("/{id}")
    public ResponseEntity<PrestationDTO> modifier(
            @PathVariable("id") Long id,
            @RequestBody PrestationDTO dto) {

        return ResponseEntity.ok(
                prestationService.modifierPrestation(id, dto));
    }

    // Supprimer une prestation
    @Operation(summary = "Supprimer une prestation")
    @ApiResponse(
            responseCode = "204",
            description = "Prestation supprimee avec succes"
    )
    @PreAuthorize("hasAnyRole('HOTE','ADMIN')")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> supprimer(
            @PathVariable("id") Long id) {

        prestationService.supprimerPrestation(id);

        return ResponseEntity.noContent().build();
    }

    // Composition des API MS3 et MS1
    @Operation(
            summary = "Afficher le detail enrichi d'une prestation"
    )
    @ApiResponse(
            responseCode = "200",
            description = "Detail de la prestation et de son hebergement"
    )
    @PreAuthorize("hasAnyRole('VOYAGEUR','HOTE','ADMIN')")
    @GetMapping("/{id}/detail")
    public PrestationDetailResponse afficherDetail(
            @PathVariable("id") Long id) {

        return prestationService.afficherDetail(id);
    }

    // Filtrer les prestations par hebergement
    @Operation(
            summary = "Afficher les prestations d'un hebergement"
    )
    @PreAuthorize("hasAnyRole('VOYAGEUR','HOTE','ADMIN')")
    @GetMapping("/par-hebergement/{hebergementId}")
    public List<PrestationDTO> afficherParHebergement(
            @PathVariable("hebergementId") Long hebergementId) {

        return prestationService.afficherParHebergement(
                hebergementId);
    }
}
