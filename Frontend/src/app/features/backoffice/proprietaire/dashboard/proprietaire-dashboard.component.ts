import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { IconDirective } from '@coreui/icons-angular';
import { AuthService } from '../../../../core/auth/auth.service';
import { HebergementService } from '../../../../core/services/hebergement.service';
import { ReservationService } from '../../../../core/services/reservation.service';
import { AvisService } from '../../../../core/services/avis.service';
import { MaisonResponse } from '../../../../shared/models/hebergement.model';
import { ReservationResponse } from '../../../../shared/models/reservation.model';
import { AvisResponseDTO } from '../../../../shared/models/avis.model';
import { formatDateFr } from '../../../../core/config/backoffice.config';
import { formatCurrencyTND } from '../../../../shared/utilities/format.utils';
import { BoPageHeaderComponent } from '../../shared/bo-page-header.component';
import { BoKpiCardComponent } from '../../shared/kpi-card.component';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';

@Component({
  selector: 'app-proprietaire-dashboard',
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
      title="Tableau de bord — Propriétaire"
      [subtitle]="'Bienvenue ' + (auth.profile()?.fullName || '') + ' : suivi exclusif de vos hébergements, réservations et avis.'"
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
        label="Mes hébergements"
        [value]="maisons().length"
        icon="cil-home"
        tone="primary"
        [hint]="totalChambres() + ' chambre(s)'"
        [loading]="loading()"
      />
      <app-bo-kpi-card
        label="Réservations reçues"
        [value]="reservations().length"
        icon="cil-calendar"
        tone="teal"
        [hint]="nbConfirmees() + ' confirmée(s)'"
        [loading]="loading()"
      />
      <app-bo-kpi-card
        label="Avis reçus"
        [value]="avisList().length"
        icon="cil-comment-bubble"
        tone="success"
        [hint]="'Moyenne : ' + moyenneAvis() + ' / 5'"
        [loading]="loading()"
      />
      <app-bo-kpi-card
        label="Avis sans réponse"
        [value]="avisSansReponse()"
        icon="cil-envelope-open"
        tone="accent"
        hint="À traiter"
        [loading]="loading()"
      />
    </div>

    <div class="bo-grid-2">
      <section class="bo-card">
        <div class="bo-card__head">
          <h2>Avis récents sur mes biens</h2>
          <a routerLink="/proprietaire/avis" class="bo-btn bo-btn--outline bo-btn--sm">Répondre</a>
        </div>
        <div class="bo-card__body">
          <div class="bo-loading" *ngIf="loading()"><div class="bo-spinner"></div></div>
          <p class="bo-muted mb-0" *ngIf="!loading() && recentAvis().length === 0">
            Aucun avis reçu pour l'instant.
          </p>
          <div class="bo-quick-list" *ngIf="!loading() && recentAvis().length > 0">
            <a routerLink="/proprietaire/avis" class="bo-quick-row" *ngFor="let a of recentAvis()">
              <div>
                <div class="bo-cell-strong">{{ a.voyageurId }} · {{ a.note }}/5</div>
                <div class="bo-cell-sub">{{ a.commentaire || 'Sans commentaire' }}</div>
              </div>
              <span class="bo-pill" [class.bo-pill--active]="!!a.reponseContenu" [class.bo-pill--inactive]="!a.reponseContenu">
                {{ a.reponseContenu ? 'Répondu' : 'À répondre' }}
              </span>
            </a>
          </div>
        </div>
      </section>

      <section class="bo-card">
        <div class="bo-card__head">
          <h2>Dernières réservations reçues</h2>
          <a routerLink="/proprietaire/reservations" class="bo-btn bo-btn--outline bo-btn--sm">Voir tout</a>
        </div>
        <div class="bo-card__body">
          <div class="bo-loading" *ngIf="loading()"><div class="bo-spinner"></div></div>
          <p class="bo-muted mb-0" *ngIf="!loading() && recentReservations().length === 0">
            Aucune réservation reçue pour l'instant.
          </p>
          <div class="bo-quick-list" *ngIf="!loading() && recentReservations().length > 0">
            <a routerLink="/proprietaire/reservations" class="bo-quick-row" *ngFor="let r of recentReservations()">
              <div>
                <div class="bo-cell-strong">#{{ r.identifiant }} — {{ r.identifiantVoyageur }}</div>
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
export class ProprietaireDashboardComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly hebergements = inject(HebergementService);
  private readonly reservationService = inject(ReservationService);
  private readonly avisService = inject(AvisService);

  readonly formatDate = formatDateFr;
  readonly formatPrix = formatCurrencyTND;

  readonly loading = signal(true);
  readonly partialWarning = signal('');
  readonly maisons = signal<MaisonResponse[]>([]);
  readonly reservations = signal<ReservationResponse[]>([]);
  readonly avisList = signal<AvisResponseDTO[]>([]);

  readonly totalChambres = computed(() =>
    this.maisons().reduce((sum, m) => sum + (m.chambres?.length || 0), 0)
  );
  readonly nbConfirmees = computed(
    () => this.reservations().filter((r) => r.statut === 'CONFIRMEE').length
  );
  readonly avisSansReponse = computed(
    () => this.avisList().filter((a) => !a.reponseContenu).length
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
    [...this.reservations()]
      .sort((a, b) => b.identifiant - a.identifiant)
      .slice(0, 5)
  );

  ngOnInit(): void {
    this.charger();
  }

  charger(): void {
    const username = this.auth.getUsername();
    if (!username) {
      this.loading.set(false);
      return;
    }
    this.loading.set(true);
    const unavailable: string[] = [];

    forkJoin({
      maisons: this.hebergements.parProprietaire(username).pipe(
        catchError(() => { unavailable.push('Hébergements'); return of([]); })
      ),
      reservations: this.reservationService.listerReservations(undefined, username).pipe(
        catchError(() => { unavailable.push('Réservations'); return of([]); })
      ),
      avis: this.avisService.listerAvisParProprietaire(username).pipe(
        catchError(() => { unavailable.push('Avis'); return of([]); })
      ),
    }).subscribe(({ maisons, reservations, avis }) => {
      this.maisons.set(maisons);
      this.reservations.set(reservations);
      this.avisList.set(avis);
      this.partialWarning.set(
        unavailable.length
          ? `Certains services n'ont pas répondu : ${unavailable.join(', ')}.`
          : ''
      );
      this.loading.set(false);
    });
  }
}

