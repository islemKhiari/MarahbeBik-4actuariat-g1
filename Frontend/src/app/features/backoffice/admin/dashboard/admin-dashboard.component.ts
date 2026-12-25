import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { IconDirective } from '@coreui/icons-angular';
import { HebergementService } from '../../../../core/services/hebergement.service';
import { PrestationService } from '../../../../core/services/prestation.service';
import { ReservationService } from '../../../../core/services/reservation.service';
import { RecommandationService } from '../../../../core/services/recommandation.service';
import { AvisService } from '../../../../core/services/avis.service';
import { BoPageHeaderComponent } from '../../shared/bo-page-header.component';
import { BoKpiCardComponent } from '../../shared/kpi-card.component';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { AvisResponseDTO, SignalementResponseDTO } from '../../../../shared/models/avis.model';
import { ReservationResponse } from '../../../../shared/models/reservation.model';
import { formatDateFr } from '../../../../core/config/backoffice.config';
import { formatCurrencyTND } from '../../../../shared/utilities/format.utils';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    IconDirective,
    BoPageHeaderComponent,
    BoKpiCardComponent,
    StatusBadgeComponent,
  ],
  template: `
    <app-bo-page-header
      title="Tableau de bord — Administration"
      subtitle="Vue globale de l'activité MarahbeBik sur l'ensemble des microservices."
    >
      <button type="button" class="bo-btn bo-btn--outline" (click)="charger()" [disabled]="loading()">
        <svg cIcon name="cil-reload" size="sm"></svg>
        Actualiser
      </button>
    </app-bo-page-header>

    <div class="bo-alert bo-alert--warning mb-4" *ngIf="partialWarning()">
      <svg cIcon name="cil-warning" size="sm"></svg>
      <span>{{ partialWarning() }}</span>
    </div>

    <div class="bo-kpi-grid mb-4">
      <app-bo-kpi-card
        label="Hébergements"
        [value]="nbMaisons()"
        icon="cil-home"
        tone="primary"
        [loading]="loading()"
      />
      <app-bo-kpi-card
        label="Prestations actives"
        [value]="nbPrestations()"
        icon="cil-compass"
        tone="teal"
        [loading]="loading()"
      />
      <app-bo-kpi-card
        label="Réservations"
        [value]="nbReservations()"
        icon="cil-calendar"
        tone="accent"
        [hint]="nbConfirmees() + ' confirmée(s)'"
        [loading]="loading()"
      />
      <app-bo-kpi-card
        label="Recommandations"
        [value]="nbRecommandations()"
        icon="cil-lightbulb"
        tone="primary"
        [loading]="loading()"
      />
      <app-bo-kpi-card
        label="Total des avis"
        [value]="nbAvis()"
        icon="cil-comment-bubble"
        tone="success"
        [hint]="'Moyenne : ' + moyenneAvis() + ' / 5'"
        [loading]="loading()"
      />
      <app-bo-kpi-card
        label="Signalements ouverts"
        [value]="nbSignalementsOuverts()"
        icon="cil-warning"
        tone="danger"
        hint="À traiter"
        [loading]="loading()"
      />
    </div>

    <div class="bo-grid-2">
      <!-- Derniers avis -->
      <section class="bo-card">
        <div class="bo-card__head">
          <h2>Derniers avis reçus</h2>
          <a routerLink="/admin/avis" class="bo-btn bo-btn--outline bo-btn--sm">Modérer</a>
        </div>
        <div class="bo-card__body">
          <div class="bo-loading" *ngIf="loading()">
            <div class="bo-spinner"></div>
          </div>
          <p class="bo-muted mb-0" *ngIf="!loading() && recentAvis().length === 0">
            Aucun avis enregistré pour le moment.
          </p>
          <div class="bo-quick-list" *ngIf="!loading() && recentAvis().length > 0">
            <a routerLink="/admin/avis" class="bo-quick-row" *ngFor="let a of recentAvis()">
              <div>
                <div class="bo-cell-strong">{{ a.voyageurId }} · {{ a.note }}/5</div>
                <div class="bo-cell-sub">{{ a.commentaire || 'Sans commentaire' }}</div>
              </div>
              <app-status-badge [status]="a.statut"></app-status-badge>
            </a>
          </div>
        </div>
      </section>

      <!-- Dernières réservations -->
      <section class="bo-card">
        <div class="bo-card__head">
          <h2>Dernières réservations</h2>
          <a routerLink="/admin/reservations" class="bo-btn bo-btn--outline bo-btn--sm">Voir tout</a>
        </div>
        <div class="bo-card__body">
          <div class="bo-loading" *ngIf="loading()">
            <div class="bo-spinner"></div>
          </div>
          <p class="bo-muted mb-0" *ngIf="!loading() && recentReservations().length === 0">
            Aucune réservation enregistrée pour le moment.
          </p>
          <div class="bo-quick-list" *ngIf="!loading() && recentReservations().length > 0">
            <a routerLink="/admin/reservations" class="bo-quick-row" *ngFor="let r of recentReservations()">
              <div>
                <div class="bo-cell-strong">
                  #{{ r.identifiant }} — {{ r.identifiantVoyageur }}
                </div>
                <div class="bo-cell-sub">
                  {{ formatDate(r.dateArrivee) }} → {{ formatDate(r.dateDepart) }} · {{ formatPrix(r.prixTotal) }}
                </div>
              </div>
              <app-status-badge [status]="r.statut"></app-status-badge>
            </a>
          </div>
        </div>
      </section>
    </div>
  `,
})
export class AdminDashboardComponent implements OnInit {
  private readonly hebergements = inject(HebergementService);
  private readonly prestations = inject(PrestationService);
  private readonly reservations = inject(ReservationService);
  private readonly recommandations = inject(RecommandationService);
  private readonly avis = inject(AvisService);

  readonly formatDate = formatDateFr;
  readonly formatPrix = formatCurrencyTND;

  readonly loading = signal(true);
  readonly partialWarning = signal('');

  readonly nbMaisons = signal(0);
  readonly nbPrestations = signal(0);
  readonly reservationsList = signal<ReservationResponse[]>([]);
  readonly nbRecommandations = signal(0);
  readonly avisList = signal<AvisResponseDTO[]>([]);
  readonly signalementsList = signal<SignalementResponseDTO[]>([]);

  readonly nbReservations = computed(() => this.reservationsList().length);
  readonly nbConfirmees = computed(
    () => this.reservationsList().filter((r) => r.statut === 'CONFIRMEE').length
  );
  readonly nbAvis = computed(() => this.avisList().length);
  readonly nbSignalementsOuverts = computed(
    () => this.signalementsList().filter((s) => s.statut === 'EN_ATTENTE').length
  );
  readonly moyenneAvis = computed(() => {
    const list = this.avisList();
    if (!list.length) return '0,0';
    const avg = list.reduce((sum, a) => sum + (a.note || 0), 0) / list.length;
    return avg.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  });
  readonly recentAvis = computed(() =>
    [...this.avisList()]
      .sort((a, b) => new Date(b.dateCreation).getTime() - new Date(a.dateCreation).getTime())
      .slice(0, 5)
  );
  readonly recentReservations = computed(() =>
    [...this.reservationsList()]
      .sort((a, b) => b.identifiant - a.identifiant)
      .slice(0, 5)
  );

  ngOnInit(): void {
    this.charger();
  }

  charger(): void {
    this.loading.set(true);
    const unavailable: string[] = [];

    forkJoin({
      maisons: this.hebergements.listerMaisons().pipe(
        catchError(() => { unavailable.push('Hébergements'); return of([]); })
      ),
      prestations: this.prestations.listerPrestations().pipe(
        catchError(() => { unavailable.push('Prestations'); return of([]); })
      ),
      reservations: this.reservations.listerReservations().pipe(
        catchError(() => { unavailable.push('Réservations'); return of([]); })
      ),
      recommandations: this.recommandations.listerRecommandations().pipe(
        catchError(() => { unavailable.push('Recommandations'); return of([]); })
      ),
      avis: this.avis.listerTousLesAvis().pipe(
        catchError(() => { unavailable.push('Avis'); return of([]); })
      ),
      signalements: this.avis.listerSignalements().pipe(
        catchError(() => of([]))
      ),
    }).subscribe((res) => {
      this.nbMaisons.set(res.maisons.length);
      this.nbPrestations.set(res.prestations.length);
      this.reservationsList.set(res.reservations);
      this.nbRecommandations.set(res.recommandations.length);
      this.avisList.set(res.avis);
      this.signalementsList.set(res.signalements);
      this.partialWarning.set(
        unavailable.length
          ? `Certains services n'ont pas répondu : ${unavailable.join(', ')}. Vérifiez qu'ils sont démarrés.`
          : ''
      );
      this.loading.set(false);
    });
  }
}

