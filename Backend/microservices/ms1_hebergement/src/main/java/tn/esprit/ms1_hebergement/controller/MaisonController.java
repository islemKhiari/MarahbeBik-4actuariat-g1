package tn.esprit.ms1_hebergement.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import tn.esprit.ms1_hebergement.dto.MaisonRequest;
import tn.esprit.ms1_hebergement.dto.MaisonResponse;
import tn.esprit.ms1_hebergement.service.MaisonService;

import java.math.BigDecimal;
import java.util.List;

@RestController
@RequestMapping("/api/maisons")
@RequiredArgsConstructor
@Tag(name = "Maisons",
        description = "Gestion des maisons d'hôtes")
public class MaisonController {

    private final MaisonService maisonService;

    @Operation(summary = "Lister les maisons",
            description = "Liste les maisons avec filtres optionnels : ville, capacité et budget maximum")
    @ApiResponse(responseCode = "200",
            description = "Liste des maisons récupérée")
    @PreAuthorize("hasAnyRole('VOYAGEUR','HOTE','ADMIN')")
    @GetMapping
    public List<MaisonResponse> lister(
            @Parameter(description = "Ville de la maison", example = "Tunis")
            @RequestParam(required = false) String ville,
            @Parameter(description = "Capacité minimale demandée", example = "4")
            @RequestParam(required = false) Integer capacite,
            @Parameter(description = "Budget maximum par nuit", example = "200")
            @RequestParam(required = false) BigDecimal budgetMax) {
        return maisonService.lister(ville, capacite, budgetMax);
    }

    @Operation(summary = "Afficher une maison par ID",
            description = "Appelé aussi par les autres microservices via OpenFeign")
    @ApiResponse(responseCode = "200",
            description = "Maison trouvée")
    @ApiResponse(responseCode = "404",
            description = "Maison introuvable")
    @PreAuthorize("hasAnyRole('VOYAGEUR','HOTE','ADMIN')")
    @GetMapping("/{id}")
    public MaisonResponse trouver(@PathVariable Long id) {
        return maisonService.trouver(id);
    }

    // Tester le Load Balancing
    @Operation(summary = "Afficher le port de l'instance",
            description = "Permet d'identifier l'instance sélectionnée par la Gateway (test du load balancing)")
    @ApiResponse(responseCode = "200",
            description = "Port de l'instance retourné")
    @PreAuthorize("hasAnyRole('VOYAGEUR','HOTE','ADMIN')")
    @GetMapping("/port")
    public String getPort(HttpServletRequest request) {
        return "Reponse depuis Hebergement - Port : "
                + request.getLocalPort();
    }

    @Operation(summary = "Lister les maisons d'un propriétaire")
    @ApiResponse(responseCode = "200",
            description = "Liste des maisons du propriétaire récupérée")
    @PreAuthorize("hasAnyRole('HOTE','ADMIN')")
    @GetMapping("/proprietaire/{proprietaireId}")
    public List<MaisonResponse> listerParProprietaire(@PathVariable String proprietaireId) {
        return maisonService.listerParProprietaire(proprietaireId);
    }

    @Operation(summary = "Ajouter une maison")
    @ApiResponse(responseCode = "201",
            description = "Maison créée avec succès")
    @ApiResponse(responseCode = "400",
            description = "Données invalides")
    @PreAuthorize("hasAnyRole('HOTE','ADMIN')")
    @PostMapping
    public ResponseEntity<MaisonResponse> creer(@Valid @RequestBody MaisonRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(maisonService.creer(request));
    }

    @Operation(summary = "Modifier une maison")
    @ApiResponse(responseCode = "200",
            description = "Maison modifiée avec succès")
    @ApiResponse(responseCode = "400",
            description = "Données invalides")
    @ApiResponse(responseCode = "404",
            description = "Maison introuvable")
    @PreAuthorize("hasAnyRole('HOTE','ADMIN')")
    @PutMapping("/{id}")
    public MaisonResponse modifier(@PathVariable Long id, @Valid @RequestBody MaisonRequest request) {
        return maisonService.modifier(id, request);
    }

    @Operation(summary = "Supprimer une maison")
    @ApiResponse(responseCode = "204",
            description = "Maison supprimée avec succès")
    @ApiResponse(responseCode = "404",
            description = "Maison introuvable")
    @PreAuthorize("hasAnyRole('HOTE','ADMIN')")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> supprimer(@PathVariable Long id) {
        maisonService.supprimer(id);
        return ResponseEntity.noContent().build();
    }
}