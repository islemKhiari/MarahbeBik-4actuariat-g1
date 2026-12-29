import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import {
  faStar,
  faShareNodes,
  faUsers,
  faBed,
  faCalendarCheck,
  faPlus,
  faTrash,
  faFlag,
  faArrowLeft,
} from '@fortawesome/free-solid-svg-icons';
import { catchError, of } from 'rxjs';
import { HebergementService } from '../../../core/services/hebergement.service';
import { ReservationService } from '../../../core/services/reservation.service';
import { PrestationService } from '../../../core/services/prestation.service';
import { AvisService } from '../../../core/services/avis.service';
import { AuthService } from '../../../core/auth/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import {
  ChambreResponse,
  MaisonResponse,
  TYPE_CHAMBRE_LABELS,
  TYPE_EQUIPEMENT_META,
  TypeEquipement,
} from '../../../shared/models/hebergement.model';
import {
  BlocResponse,
  InviteDTO,
  PolitiqueAnnulationResponse,
} from '../../../shared/models/reservation.model';
import { PrestationDTO } from '../../../shared/models/prestation.model';
import { AvisResponseDTO } from '../../../shared/models/avis.model';
import {
  FALLBACK_STAY_IMAGE,
  extractErrorMessage,
  formatCurrencyTND,
  formatDateISO,
  nightsBetween,
} from '../../../shared/utilities/format.utils';
import { PrestationCardComponent } from '../../../shared/components/prestation-card/prestation-card.component';
import { StarRatingComponent } from '../../../shared/components/star-rating/star-rating.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { MeteoMaisonComponent } from './meteo-maison.component';
import { PrixDeviseComponent } from './prix-devise.component';
import { CarteMaisonComponent } from './carte-maison.component';

@Component({
  selector: 'app-hebergement-detail',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    MatDatepickerModule,
    MatNativeDateModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    FontAwesomeModule,
    PrestationCardComponent,
    StarRatingComponent,
    EmptyStateComponent,
    MeteoMaisonComponent,
    PrixDeviseComponent,
    CarteMaisonComponent,
  ],
  templateUrl: './hebergement-detail.component.html',
  styleUrls: ['./hebergement-detail.component.scss'],
})
export class HebergementDetailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  readonly router = inject(Router);
  private hebergementService = inject(HebergementService);
  private reservationService = inject(ReservationService);
  private prestationService = inject(PrestationService);
  private avisService = inject(AvisService);
  private notification = inject(NotificationService);
  readonly auth = inject(AuthService);

  maison: MaisonResponse | null = null;
  selectedChambre: ChambreResponse | null = null;
  prestations: PrestationDTO[] = [];
  avisList: AvisResponseDTO[] = [];
  moyenneNote = 0;
  politiques: PolitiqueAnnulationResponse[] = [];
  blocs: BlocResponse[] = [];

  loading = true;
  errorMessage = '';
  needsAuth = false;

  // Formulaire de réservation MS2
  minDate = new Date();
  dateArrivee: Date | null = null;
  dateDepart: Date | null = null;
  politiqueId: number | null = null;
  invites: InviteDTO[] = [{ nomComplet: '', age: 30 }];

  checkingDispo = false;
  disponible: boolean | null = null;
  dispoError = '';
  submittingBooking = false;

  // Formulaire d'avis MS4
  showSignalementFor: AvisResponseDTO | null = null;
  signalementMotif = '';
  submittingSignalement = false;

  // Icons
  faStar = faStar;
  faShareNodes = faShareNodes;
  faUsers = faUsers;
  faBed = faBed;
  faCalendarCheck = faCalendarCheck;
  faPlus = faPlus;
  faTrash = faTrash;
  faFlag = faFlag;
  faArrowLeft = faArrowLeft;

  ngOnInit(): void {
    const start = new Date();
    start.setDate(start.getDate() + 3);
    const end = new Date();
    end.setDate(end.getDate() + 5);
    this.dateArrivee = start;
    this.dateDepart = end;

    this.route.paramMap.subscribe((params) => {
      const id = Number(params.get('id'));
      if (id) this.loadAll(id);
    });
  }

  private loadAll(maisonId: number): void {
    this.loading = true;
    this.errorMessage = '';
    this.needsAuth = false;

    this.hebergementService.trouverMaison(maisonId).subscribe({
      next: (maison) => {
        this.maison = maison;
        this.loading = false;
        if (maison.chambres?.length) {
          this.selectChambre(maison.chambres[0]);
        }
        if (this.auth.isAuthenticated() && this.auth.profile()?.fullName) {
          this.invites[0].nomComplet = this.auth.profile()!.fullName;
        }
        this.loadRelated(maisonId);
      },
      error: (err) => {
        this.loading = false;
        if (err.status === 401) {
          this.needsAuth = true;
        } else {
          this.errorMessage = extractErrorMessage(err);
        }
      },
    });
  }

  chargementPrestations = false;
  erreurPrestations = false;

  chargerPrestations(maisonId: number) {
    this.prestations = [];
    this.chargementPrestations = true;
    this.erreurPrestations = false;
    this.prestationService.listerParHebergement(maisonId).subscribe({
      next: data => { this.prestations = data; this.chargementPrestations = false; },
      error: () => { this.erreurPrestations = true; this.chargementPrestations = false; }
    });
  }

  private loadRelated(maisonId: number): void {
    this.chargerPrestations(maisonId);

    // MS4 Avis publiés + moyenne
    this.avisService
      .listerAvisPubliesParMaison(maisonId)
      .pipe(catchError(() => of([])))
      .subscribe((data) => (this.avisList = data));

    this.avisService
      .getMoyenneMaison(maisonId)
      .pipe(catchError(() => of(0)))
      .subscribe((avg) => (this.moyenneNote = avg || 0));

    // MS2 Politiques d'annulation actives
    this.reservationService
      .listerPolitiquesAnnulation()
      .pipe(catchError(() => of([])))
      .subscribe((data) => {
        this.politiques = data.filter((p) => p.active);
      });
  }

  selectChambre(chambre: ChambreResponse): void {
    this.selectedChambre = chambre;
    this.disponible = null;
    this.dispoError = '';
    if (this.invites.length > chambre.capacite) {
      this.invites = this.invites.slice(0, chambre.capacite);
    }
    this.reservationService
      .listerBlocsParChambre(chambre.id)
      .pipe(catchError(() => of([])))
      .subscribe((data) => (this.blocs = data));
  }

  get galleryImages(): string[] {
    if (!this.maison?.photos?.length) return [FALLBACK_STAY_IMAGE];
    return this.maison.photos;
  }

  getTypeLabel(type: ChambreResponse['type']): string {
    return TYPE_CHAMBRE_LABELS[type] ?? type;
  }

  getEquipementMeta(type: TypeEquipement) {
    return TYPE_EQUIPEMENT_META[type] ?? { label: type, icon: 'check_circle' };
  }

  get nights(): number {
    if (!this.dateArrivee || !this.dateDepart) return 0;
    return nightsBetween(this.dateArrivee, this.dateDepart);
  }

  get supplementsPerNight(): number {
    if (!this.selectedChambre?.equipements?.length) return 0;
    return this.selectedChambre.equipements.reduce(
      (sum, eq) => sum + (Number(eq.supplement) || 0),
      0
    );
  }

  get estimatedTotal(): number {
    if (!this.selectedChambre || this.nights <= 0) return 0;
    return (Number(this.selectedChambre.prixParNuit) + this.supplementsPerNight) * this.nights;
  }

  addInvite(): void {
    if (!this.selectedChambre) return;
    if (this.invites.length >= this.selectedChambre.capacite) {
      this.notification.warning(
        `Capacité maximale atteinte (${this.selectedChambre.capacite} voyageurs).`
      );
      return;
    }
    this.invites.push({ nomComplet: '', age: 25 });
  }

  removeInvite(index: number): void {
    if (this.invites.length <= 1) return;
    this.invites.splice(index, 1);
  }

  checkAvailability(): void {
    if (!this.selectedChambre || !this.dateArrivee || !this.dateDepart) {
      this.notification.warning('Veuillez sélectionner une chambre et des dates.');
      return;
    }
    if (this.nights <= 0) {
      this.notification.warning('La date de départ doit être après la date d’arrivée.');
      return;
    }
    this.checkingDispo = true;
    this.disponible = null;
    this.dispoError = '';

    this.reservationService
      .verifierDisponibilite(
        this.selectedChambre.id,
        formatDateISO(this.dateArrivee),
        formatDateISO(this.dateDepart)
      )
      .subscribe({
        next: (res) => {
          this.checkingDispo = false;
          this.disponible = res.disponible;
        },
        error: (err) => {
          this.checkingDispo = false;
          this.dispoError = extractErrorMessage(err);
        },
      });
  }

  submitReservation(): void {
    if (!this.auth.isAuthenticated()) {
      this.auth.login(this.router.url);
      return;
    }
    if (!this.auth.isVoyageur()) {
      this.notification.warning('Seuls les comptes voyageurs peuvent effectuer une réservation.');
      return;
    }
    if (!this.maison || !this.selectedChambre || !this.dateArrivee || !this.dateDepart) {
      return;
    }
    if (this.nights <= 0) {
      this.notification.warning('La date de départ doit être après la date d’arrivée.');
      return;
    }
    const invalidInvite = this.invites.some(
      (i) => !i.nomComplet?.trim() || i.age === null || i.age < 0 || i.age > 120
    );
    if (invalidInvite) {
      this.notification.warning('Veuillez renseigner le nom complet et l’âge (0–120) de chaque voyageur.');
      return;
    }

    this.submittingBooking = true;
    this.reservationService
      .creerReservation({
        identifiantHebergement: this.maison.id,
        identifiantChambre: this.selectedChambre.id,
        dateArrivee: formatDateISO(this.dateArrivee),
        dateDepart: formatDateISO(this.dateDepart),
        voyageurs: this.invites.map((i) => ({
          nomComplet: i.nomComplet.trim(),
          age: Number(i.age),
        })),
        politiqueAnnulationId: this.politiqueId,
      })
      .subscribe({
        next: () => {
          this.submittingBooking = false;
          this.notification.success('Réservation confirmée avec succès !');
          this.router.navigate(['/voyageur/reservations']);
        },
        error: (err) => {
          this.submittingBooking = false;
          this.notification.error(extractErrorMessage(err));
        },
      });
  }

  openSignalement(avis: AvisResponseDTO): void {
    if (!this.auth.isAuthenticated()) {
      this.auth.login(this.router.url);
      return;
    }
    this.showSignalementFor = avis;
    this.signalementMotif = '';
  }

  submitSignalement(): void {
    if (!this.showSignalementFor || !this.signalementMotif.trim()) {
      this.notification.warning('Veuillez indiquer le motif du signalement.');
      return;
    }
    this.submittingSignalement = true;
    this.avisService
      .signalerAvis(this.showSignalementFor.id, {
        signaleurId: this.auth.getUsername(),
        motif: this.signalementMotif.trim(),
      })
      .subscribe({
        next: () => {
          this.submittingSignalement = false;
          this.showSignalementFor = null;
          this.signalementMotif = '';
          this.notification.success('Signalement envoyé à la modération.');
        },
        error: (err) => {
          this.submittingSignalement = false;
          this.notification.error(extractErrorMessage(err));
        },
      });
  }

  sharePage(): void {
    navigator.clipboard.writeText(window.location.href).then(() => {
      this.notification.info('Lien copié dans le presse-papiers.');
    });
  }

  onImgError(ev: Event): void {
    (ev.target as HTMLImageElement).src = FALLBACK_STAY_IMAGE;
  }

  formatPrice(value: number): string {
    return formatCurrencyTND(value);
  }
}
