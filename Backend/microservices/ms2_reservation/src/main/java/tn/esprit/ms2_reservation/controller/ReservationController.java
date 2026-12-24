package tn.esprit.ms2_reservation.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import tn.esprit.ms2_reservation.dto.ChangementStatutRequest;
import tn.esprit.ms2_reservation.dto.ReservationRequest;
import tn.esprit.ms2_reservation.dto.ReservationResponse;
import tn.esprit.ms2_reservation.entity.StatutReservation;
import tn.esprit.ms2_reservation.service.ReservationService;
import org.springframework.security.core.Authentication;
import java.util.List;
@RestController
@RequestMapping("/api/reservations")
@RequiredArgsConstructor
@Tag(name = "Réservations",
        description = "Gestion des réservations de chambres (création, annulation, fin de séjour)")
public class ReservationController {

    private final ReservationService reservationService;

    @Operation(summary = "Lister les réservations",
            description = "Filtres optionnels : voyageur, hôte et statut (combinables)")
    @ApiResponse(responseCode = "200",
            description = "Liste des réservations récupérée")
    @ApiResponse(responseCode = "400",
            description = "Valeur de statut invalide (CONFIRMEE, ANNULEE ou TERMINEE)")
    @GetMapping
    public List<ReservationResponse> lister(
            @RequestParam(required = false) String voyageurId,
            @RequestParam(required = false) String hoteId,
            @RequestParam(required = false) StatutReservation statut,
            Authentication authentication) {

        return reservationService.lister(
                voyageurId, hoteId, statut, authentication);
    }

    // Sera aussi appelé par MS3 (OpenFeign) pour vérifier un séjour
    @Operation(summary = "Afficher une réservation par ID",
            description = "Appelé aussi par MS3 via OpenFeign pour vérifier un séjour")
    @ApiResponse(responseCode = "200",
            description = "Réservation trouvée")
    @ApiResponse(responseCode = "404",
            description = "Réservation introuvable")
    @GetMapping("/{id}")
    public ReservationResponse trouver(
            @PathVariable Long id,
            Authentication authentication) {

        return reservationService.trouver(id, authentication);
    }

    @Operation(summary = "Vérifier si une maison a des réservations actives",
            description = "Appelé par MS1 via OpenFeign avant la suppression d'une maison")
    @ApiResponse(responseCode = "200",
            description = "true si au moins une réservation CONFIRMEE existe")
    @GetMapping("/maison/{maisonId}/actives")
    public boolean aReservationsActivesPourMaison(@PathVariable Long maisonId) {
        return reservationService.aReservationsActivesPourMaison(maisonId);
    }

    @Operation(summary = "Vérifier si une chambre a des réservations actives",
            description = "Appelé par MS1 via OpenFeign avant la suppression d'une chambre")
    @ApiResponse(responseCode = "200",
            description = "true si au moins une réservation CONFIRMEE existe")
    @GetMapping("/chambre/{chambreId}/actives")
    public boolean aReservationsActivesPourChambre(@PathVariable Long chambreId) {
        return reservationService.aReservationsActivesPourChambre(chambreId);
    }

    @Operation(summary = "Afficher le port de l'instance",
            description = "Permet d'identifier l'instance sélectionnée par la Gateway (test du load balancing)")
    @ApiResponse(responseCode = "200",
            description = "Port de l'instance qui a répondu")
    @GetMapping("/port")
    public String getPort(HttpServletRequest request) {
        return "Réponse depuis Reservation - Port : "
                + request.getLocalPort();
    }

    @Operation(summary = "Créer une réservation",
            description = "Vérifie auprès de MS1 la chambre, la capacité et le prix, contrôle la disponibilité, "
                    + "calcule le prix total (nuits x (prix par nuit + suppléments)) puis bloque la chambre")
    @ApiResponse(responseCode = "201",
            description = "Réservation créée avec succès (statut CONFIRMEE)")
    @ApiResponse(responseCode = "400",
            description = "Données invalides, date passée, capacité dépassée, chambre indisponible ou politique d'annulation inactive")
    @ApiResponse(responseCode = "404",
            description = "Hébergement, chambre ou politique d'annulation introuvable")
    @ApiResponse(responseCode = "503",
            description = "Service hébergement (MS1) indisponible")
    @PostMapping
    public ResponseEntity<ReservationResponse> creer(@Valid @RequestBody ReservationRequest request,Authentication authentication) {
        return ResponseEntity.status(HttpStatus.CREATED).body(reservationService.creer(request,authentication.getName()));
    }

    @Operation(summary = "Annuler une réservation",
            description = "CONFIRMEE vers ANNULEE : calcule la pénalité selon la politique d'annulation et libère la chambre")
    @ApiResponse(responseCode = "200",
            description = "Réservation annulée avec succès")
    @ApiResponse(responseCode = "400",
            description = "Données invalides ou réservation déjà annulée ou terminée")
    @ApiResponse(responseCode = "404",
            description = "Réservation introuvable")
    @PostMapping("/{id}/annuler")
    public ReservationResponse annuler(
            @PathVariable Long id,
            @Valid @RequestBody ChangementStatutRequest request,
            Authentication authentication) {

        return reservationService.annuler(id, request, authentication);
    }

    @Operation(summary = "Terminer une réservation",
            description = "CONFIRMEE vers TERMINEE : possible une fois le séjour commencé")
    @ApiResponse(responseCode = "200",
            description = "Réservation terminée avec succès")
    @ApiResponse(responseCode = "400",
            description = "Données invalides, séjour pas encore commencé ou réservation déjà annulée ou terminée")
    @ApiResponse(responseCode = "404",
            description = "Réservation introuvable")
    @PostMapping("/{id}/terminer")
    public ReservationResponse terminer(
            @PathVariable Long id,
            @Valid @RequestBody ChangementStatutRequest request,
            Authentication authentication) {

        return reservationService.terminer(id, request, authentication);
    }
}
