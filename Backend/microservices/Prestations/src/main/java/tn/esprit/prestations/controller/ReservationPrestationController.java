package tn.esprit.prestations.controller;

import tn.esprit.prestations.dto.ReservationPrestationDTO;
import tn.esprit.prestations.dto.ChoixSejour;
import tn.esprit.prestations.dto.SejourCatalogue;
import tn.esprit.prestations.dto.PrestationDTO;
import tn.esprit.prestations.dto.ReservationResponse;
import tn.esprit.prestations.dto.ReservationPrestationDetailResponse;

import tn.esprit.prestations.service.ReservationPrestationService;
import tn.esprit.prestations.feignClient.ReservationClient;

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
@RequestMapping("/api/reservations-prestations")
@AllArgsConstructor
@Tag(
        name = "Réservations de prestations",
        description = "Gestion sécurisée des réservations "
                + "des prestations touristiques"
)
public class ReservationPrestationController {

    private final ReservationPrestationService reservationService;
    private final ReservationClient reservationClient;

    @PreAuthorize("hasRole('VOYAGEUR')")
    @PostMapping("/{id}/billet")
    public ResponseEntity<tn.esprit.prestations.dto.Billet> billet(@PathVariable Long id) {
        return ResponseEntity.ok().cacheControl(org.springframework.http.CacheControl.noStore())
                .body(reservationService.billet(id));
    }

    // =====================================================
    // Communication synchrone avec MS2 via OpenFeign
    // =====================================================

    @PreAuthorize("hasRole('VOYAGEUR')")
    @GetMapping("/mes-reservations")
    public List<ReservationPrestationDTO> mesReservations() {
        return reservationService.mesReservations();
    }

    @PreAuthorize("hasRole('VOYAGEUR')")
    @GetMapping("/mes-sejours")
    @Operation(summary = "Mes séjours confirmés et le nombre d’activités disponibles pour chacun")
    public List<SejourCatalogue> sejoursCatalogue() {
        return reservationService.sejoursCatalogue();
    }

    @PreAuthorize("hasRole('VOYAGEUR')")
    @GetMapping("/sejours-disponibles/{prestationId}")
    public List<ChoixSejour> sejours(@PathVariable Long prestationId) {
        return reservationService.sejours(prestationId);
    }

    @PreAuthorize("hasRole('VOYAGEUR')")
    @GetMapping("/disponibles/{sejourId}")
    public List<PrestationDTO> disponibles(@PathVariable Long sejourId, @RequestParam(required=false) Integer places) {
        return reservationService.disponibles(sejourId, places);
    }

    @PreAuthorize("hasRole('VOYAGEUR')")
    @GetMapping("/{id}/options-modification")
    @Operation(summary = "Horaires et participants disponibles pour modifier sa réservation")
    public ChoixSejour options(@PathVariable Long id) {
        return reservationService.optionsModification(id);
    }

    @PreAuthorize("hasRole('VOYAGEUR')")
    @PostMapping("/devis")
    public ReservationPrestationDTO devis(@RequestBody ReservationPrestationDTO dto) {
        return reservationService.devis(dto);
    }

    @Operation(
            summary = "Récupérer une réservation de séjour via OpenFeign",
            description = "Communication synchrone entre MS3 et MS2"
    )
    @ApiResponse(
            responseCode = "200",
            description = "Réservation de séjour récupérée avec succès"
    )
    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/sejour/{id}")
    public ReservationResponse getReservationSejour(
            @PathVariable("id") Long id) {

        return reservationClient.findById(id);
    }

    // =====================================================
    // Ajouter une reservation
    // =====================================================

    @Operation(summary = "Ajouter une réservation de prestation")
    @ApiResponse(
            responseCode = "201",
            description = "Réservation créée avec succès"
    )
    @PreAuthorize("hasRole('VOYAGEUR')")
    @PostMapping
    public ResponseEntity<ReservationPrestationDTO> ajouter(
            @RequestBody ReservationPrestationDTO dto) {

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(reservationService.ajouterReservation(dto));
    }

    // =====================================================
    // Afficher toutes les reservations
    // =====================================================

    @Operation(summary = "Afficher toutes les réservations")
    @ApiResponse(
            responseCode = "200",
            description = "Liste des réservations récupérée"
    )
    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping
    public ResponseEntity<List<ReservationPrestationDTO>>
    afficherToutes() {

        return ResponseEntity.ok(
                reservationService.afficherReservations());
    }

    // =====================================================
    // Afficher une reservation par ID
    // =====================================================

    @Operation(summary = "Afficher une réservation par ID")
    @ApiResponse(
            responseCode = "200",
            description = "Réservation trouvée"
    )
    @PreAuthorize("hasAnyRole('VOYAGEUR','ADMIN')")
    @GetMapping("/{id}")
    public ResponseEntity<ReservationPrestationDTO> afficherParId(
            @PathVariable("id") Long id) {

        return ResponseEntity.ok(
                reservationService.afficherReservationParId(id));
    }

    // =====================================================
    // Modifier une reservation
    // =====================================================

    @Operation(summary = "Modifier une réservation")
    @ApiResponse(
            responseCode = "200",
            description = "Réservation modifiée avec succès"
    )
    @PreAuthorize("hasAnyRole('VOYAGEUR','ADMIN')")
    @PutMapping("/{id}")
    public ResponseEntity<ReservationPrestationDTO> modifier(
            @PathVariable("id") Long id,
            @RequestBody ReservationPrestationDTO dto) {

        return ResponseEntity.ok(
                reservationService.modifierReservation(id, dto));
    }

    // =====================================================
    // Supprimer definitivement une reservation
    // =====================================================

    @Operation(summary = "Supprimer définitivement une réservation")
    @ApiResponse(
            responseCode = "204",
            description = "Réservation supprimée avec succès"
    )
    @PreAuthorize("hasRole('ADMIN')")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> supprimer(
            @PathVariable("id") Long id) {

        reservationService.supprimerReservation(id);

        return ResponseEntity.noContent().build();
    }

    // =====================================================
    // Composition des API MS3 et MS2
    // =====================================================

    @Operation(
            summary = "Afficher le détail enrichi d'une réservation"
    )
    @PreAuthorize("hasAnyRole('VOYAGEUR','ADMIN')")
    @GetMapping("/{id}/detail")
    public ReservationPrestationDetailResponse afficherDetail(
            @PathVariable("id") Long id) {

        return reservationService.afficherDetail(id);
    }

    // =====================================================
    // Filtrer par voyageur
    // =====================================================

    @Operation(
            summary = "Afficher les réservations d'un voyageur"
    )
    @PreAuthorize("hasAnyRole('VOYAGEUR','ADMIN')")
    @GetMapping("/par-voyageur/{voyageurId}")
    public List<ReservationPrestationDTO> afficherParVoyageur(
            @PathVariable("voyageurId") String voyageurId) {

        return reservationService.afficherParVoyageur(voyageurId);
    }

    // =====================================================
    // Filtrer par sejour
    // =====================================================

    @Operation(
            summary = "Afficher les réservations d'un séjour"
    )
    @PreAuthorize("hasAnyRole('VOYAGEUR','ADMIN')")
    @GetMapping("/par-sejour/{sejourId}")
    public List<ReservationPrestationDTO> afficherParSejour(
            @PathVariable("sejourId") Long sejourId) {

        return reservationService.afficherParSejour(sejourId);
    }

    // =====================================================
    // Annuler une reservation sans suppression
    // =====================================================

    @Operation(
            summary = "Annuler une réservation de prestation",
            description = "Le voyageur peut annuler sa propre "
                    + "réservation sans la supprimer"
    )
    @ApiResponse(
            responseCode = "200",
            description = "Réservation annulée avec succès"
    )
    @ApiResponse(
            responseCode = "403",
            description = "Cette réservation ne vous appartient pas"
    )
    @ApiResponse(
            responseCode = "409",
            description = "La réservation ne peut pas être annulée"
    )
    @PreAuthorize("hasAnyRole('VOYAGEUR','ADMIN')")
    @PatchMapping("/{id}/annuler")
    public ResponseEntity<ReservationPrestationDTO> annuler(
            @PathVariable("id") Long id,
            @RequestParam(name = "revision", required = false) Long revision) {

        return ResponseEntity.ok(
                reservationService.annulerReservation(id, revision));
    }
}
