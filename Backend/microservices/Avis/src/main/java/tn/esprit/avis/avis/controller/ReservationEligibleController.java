package tn.esprit.avis.avis.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import tn.esprit.avis.avis.entity.ReservationEligible;
import tn.esprit.avis.avis.service.IReservationEligibleService;

import java.util.List;

@RestController
@RequestMapping("/api/avis/reservations-eligibles")
@RequiredArgsConstructor
@Tag(name = "Réservations Éligibles", description = "Gestion des réservations terminées autorisées à déposer un avis")
public class ReservationEligibleController {

    private final IReservationEligibleService reservationEligibleService;

    @Operation(summary = "Enregistrer une réservation éligible")
    @ApiResponse(responseCode = "201", description = "Réservation éligible enregistrée avec succès")
    @PreAuthorize("hasRole('ADMIN')")
    @PostMapping
    public ResponseEntity<ReservationEligible> enregistrer(@RequestBody ReservationEligible reservation) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(reservationEligibleService.enregistrerReservationEligible(reservation));
    }

    @Operation(summary = "Vérifier l'éligibilité d'une réservation")
    @ApiResponse(responseCode = "200", description = "Statut d'éligibilité retourné")
    @PreAuthorize("hasAnyRole('VOYAGEUR','HOTE','ADMIN')")
    @GetMapping("/{reservationId}/check")
    public ResponseEntity<Boolean> verifierEligibilite(@PathVariable Long reservationId) {
        return ResponseEntity.ok(reservationEligibleService.verifierEligibilite(reservationId));
    }

    @Operation(summary = "Afficher une réservation éligible par ID")
    @ApiResponse(responseCode = "200", description = "Réservation éligible trouvée")
    @PreAuthorize("hasAnyRole('VOYAGEUR','HOTE','ADMIN')")
    @GetMapping("/{reservationId}")
    public ResponseEntity<ReservationEligible> getById(@PathVariable Long reservationId) {
        return ResponseEntity.ok(reservationEligibleService.getById(reservationId));
    }

    @Operation(summary = "Afficher toutes les réservations éligibles")
    @ApiResponse(responseCode = "200", description = "Liste des réservations éligibles récupérée")
    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping
    public ResponseEntity<List<ReservationEligible>> getAll() {
        return ResponseEntity.ok(reservationEligibleService.getAll());
    }
}