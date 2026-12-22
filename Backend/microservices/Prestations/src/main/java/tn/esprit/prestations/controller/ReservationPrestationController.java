
package tn.esprit.prestations.controller;

import tn.esprit.prestations.dto.ReservationPrestationDTO;
import tn.esprit.prestations.service.ReservationPrestationService;

import io.swagger.v3.oas.annotations.tags.Tag;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.responses.ApiResponse;

import lombok.AllArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/reservations-prestations")
@CrossOrigin(origins = "*")
@AllArgsConstructor
@Tag(name = "Réservations de prestations",
        description = "Gestion des réservations des prestations touristiques")
public class ReservationPrestationController {

    private final ReservationPrestationService reservationService;

    // Ajouter une réservation
    @Operation(summary = "Ajouter une réservation de prestation")
    @ApiResponse(responseCode = "201",
            description = "Réservation créée avec succès")
    @PostMapping
    public ResponseEntity<ReservationPrestationDTO> ajouter(
            @RequestBody ReservationPrestationDTO dto) {

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(reservationService.ajouterReservation(dto));
    }

    // Afficher toutes les réservations
    @Operation(summary = "Afficher toutes les réservations")
    @ApiResponse(responseCode = "200",
            description = "Liste des réservations récupérée")
    @GetMapping
    public ResponseEntity<List<ReservationPrestationDTO>> afficherToutes() {

        return ResponseEntity.ok(
                reservationService.afficherReservations());
    }

    // Afficher une réservation par ID
    @Operation(summary = "Afficher une réservation par ID")
    @ApiResponse(responseCode = "200",
            description = "Réservation trouvée")
    @GetMapping("/{id}")
    public ResponseEntity<ReservationPrestationDTO> afficherParId(
            @PathVariable Long id) {

        return ResponseEntity.ok(
                reservationService.afficherReservationParId(id));
    }

    // Modifier une réservation
    @Operation(summary = "Modifier une réservation")
    @ApiResponse(responseCode = "200",
            description = "Réservation modifiée avec succès")
    @PutMapping("/{id}")
    public ResponseEntity<ReservationPrestationDTO> modifier(
            @PathVariable Long id,
            @RequestBody ReservationPrestationDTO dto) {

        return ResponseEntity.ok(
                reservationService.modifierReservation(id, dto));
    }

    // Supprimer une réservation
    @Operation(summary = "Supprimer une réservation")
    @ApiResponse(responseCode = "204",
            description = "Réservation supprimée avec succès")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> supprimer(@PathVariable Long id) {

        reservationService.supprimerReservation(id);

        return ResponseEntity.noContent().build();
    }
}
