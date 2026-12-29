package tn.esprit.ms2_reservation.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import tn.esprit.ms2_reservation.dto.BlocRequest;
import tn.esprit.ms2_reservation.dto.BlocResponse;
import tn.esprit.ms2_reservation.dto.DisponibiliteResponse;
import tn.esprit.ms2_reservation.dto.JourCalendrierResponse;
import tn.esprit.ms2_reservation.service.BlocDisponibiliteService;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/blocs")
@RequiredArgsConstructor
@Tag(name = "Blocs de disponibilité",
        description = "Périodes occupées des chambres (réservations et blocages manuels) et vérification de disponibilité")
public class BlocDisponibiliteController {

    private final BlocDisponibiliteService blocService;

    // Périodes occupées d'une chambre (réservations et blocages manuels)
    @Operation(summary = "Lister les périodes occupées d'une chambre",
            description = "Retourne les réservations et les blocages manuels de la chambre, triés par date de début")
    @ApiResponse(responseCode = "200",
            description = "Liste des périodes récupérée")
    @ApiResponse(responseCode = "400",
            description = "Paramètre chambreId manquant ou invalide")
    @GetMapping
    public List<BlocResponse> listerParChambre(
            @Parameter(description = "Identifiant de la chambre (MS1)", example = "1")
            @RequestParam Long chambreId) {
        return blocService.listerParChambre(chambreId);
    }

    @Operation(summary = "Vérifier la disponibilité d'une chambre",
            description = "Indique si la chambre est libre entre la date d'arrivée et la date de départ (le jour du départ reste libre)")
    @ApiResponse(responseCode = "200",
            description = "Résultat de la vérification de disponibilité")
    @ApiResponse(responseCode = "400",
            description = "Paramètre manquant, date invalide ou dateDepart non postérieure à dateArrivee")
    @GetMapping("/disponibilite")
    public DisponibiliteResponse disponibilite(
            @Parameter(description = "Identifiant de la chambre (MS1)", example = "1")
            @RequestParam Long chambreId,
            @Parameter(description = "Date d'arrivée (AAAA-MM-JJ)", example = "2027-01-10")
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dateArrivee,
            @Parameter(description = "Date de départ (AAAA-MM-JJ)", example = "2027-01-13")
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate dateDepart) {
        return blocService.verifierDisponibilite(chambreId, dateArrivee, dateDepart);
    }

    @Operation(summary = "Calendrier journalier d'une chambre",
            description = "Retourne l'état de chaque jour de la période [debut, fin[ : LIBRE, RESERVE (avec l'id de la réservation) ou BLOQUE (blocage manuel de l'hôte)")
    @ApiResponse(responseCode = "200",
            description = "Liste des jours avec leur statut récupérée")
    @ApiResponse(responseCode = "400",
            description = "Paramètre manquant ou dateFin non postérieure à dateDebut")
    @GetMapping("/calendrier")
    public List<JourCalendrierResponse> calendrier(
            @Parameter(description = "Identifiant de la chambre (MS1)", example = "1")
            @RequestParam Long chambreId,
            @Parameter(description = "Premier jour de la période (AAAA-MM-JJ)", example = "2027-01-01")
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate debut,
            @Parameter(description = "Jour de fin exclu (AAAA-MM-JJ)", example = "2027-02-01")
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fin) {
        return blocService.calendrier(chambreId, debut, fin);
    }

    @Operation(summary = "Créer un blocage manuel",
            description = "Bloque une chambre sur une période (maintenance, indisponibilité de l'hôte...)")
    @ApiResponse(responseCode = "201",
            description = "Blocage créé avec succès")
    @ApiResponse(responseCode = "400",
            description = "Données invalides, dates incohérentes ou chambre déjà occupée sur la période")
    @PostMapping
    public ResponseEntity<BlocResponse> creer(@Valid @RequestBody BlocRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(blocService.creerManuel(request));
    }

    @Operation(summary = "Supprimer un blocage manuel",
            description = "Seuls les blocages manuels se suppriment ici ; le bloc d'une réservation disparaît avec son annulation")
    @ApiResponse(responseCode = "204",
            description = "Blocage supprimé avec succès")
    @ApiResponse(responseCode = "400",
            description = "Le bloc appartient à une réservation : annuler la réservation")
    @ApiResponse(responseCode = "404",
            description = "Bloc introuvable")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> supprimer(
            @Parameter(description = "Identifiant du bloc", example = "1") @PathVariable Long id) {
        blocService.supprimerManuel(id);
        return ResponseEntity.noContent().build();
    }
}