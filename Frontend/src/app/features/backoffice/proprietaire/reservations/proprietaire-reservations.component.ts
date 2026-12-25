import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IconDirective } from '@coreui/icons-angular';
import { ReservationService } from '../../../../core/services/reservation.service';
import { AuthService } from '../../../../core/auth/auth.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { ReservationResponse, StatutReservation } from '../../../../shared/models/reservation.model';
import { STATUT_RESERVATION_OPTIONS, formatDateFr } from '../../../../core/config/backoffice.config';
import { extractErrorMessage, formatCurrencyTND } from '../../../../shared/utilities/format.utils';
import { BoPageHeaderComponent } from '../../shared/bo-page-header.component';
import { BoConfirmModalComponent } from '../../shared/confirm-modal.component';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';

@Component({
  selector: 'app-proprietaire-reservations',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    IconDirective,
    BoPageHeaderComponent,
    BoConfirmModalComponent,
    StatusBadgeComponent,
    EmptyStateComponent,
  ],
  template: `
    <app-bo-page-header
      title="Réservations reçues"
      subtitle="Consultez les réservations effectuées sur vos hébergements uniquement (filtrage JWT côté serveur MS2)."
    >
      <button type="button" class="bo-btn bo-btn--outline" (click)="charger()" [disabled]="loading()">
        <svg cIcon name="cil-reload" size="sm"></svg>
        Actualiser
      </button>
    </app-bo-page-header>

    <div class="bo-alert bo-alert--danger mb-4" *ngIf="error()">
      <svg cIcon name="cil-warning" size="sm"></svg>
      <span>{{ error() }}</span>
    </div>

    <div class="bo-card">
      <div class="bo-toolbar">
        <input
          type="search"
          class="bo-input"
          [(ngModel)]="searchTerm"
          placeholder="Rechercher par ID ou voyageur…"
          aria-label="Rechercher une réservation"
        />
        <select
          class="bo-select"
          [(ngModel)]="filterStatut"
          (ngModelChange)="charger()"
          aria-label="Filtrer par statut"
        >
          <option value="">Tous les statuts</option>
          <option *ngFor="let opt of statuts" [value]="opt.value">{{ opt.label }}</option>
        </select>
      </div>

      <div class="bo-loading" *ngIf="loading()">
        <div class="bo-spinner"></div>
        <span>Chargement de vos réservations…</span>
      </div>

      <div class="p-4" *ngIf="!loading() && filteredReservations.length === 0">
        <app-empty-state
          icon="event_busy"
          title="Aucune réservation reçue"
          message="Les réservations des voyageurs sur vos hébergements apparaîtront ici."
        />
      </div>

      <div class="bo-table-wrap" *ngIf="!loading() && filteredReservations.length > 0">
        <table class="bo-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Voyageur</th>
              <th>Hébergement / Chambre</th>
              <th>Séjour</th>
              <th>Voyageurs</th>
              <th>Montant</th>
              <th>Statut</th>
              <th class="text-end">Action</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let r of filteredReservations">
              <td class="bo-muted">#{{ r.identifiant }}</td>
              <td class="bo-cell-strong">{{ r.identifiantVoyageur }}</td>
              <td>
                <div>Maison #{{ r.identifiantHebergement }}</div>
                <div class="bo-cell-sub">Chambre #{{ r.identifiantChambre }}</div>
              </td>
              <td class="bo-nowrap">
                {{ formatDate(r.dateArrivee) }} → {{ formatDate(r.dateDepart) }}
              </td>
              <td>{{ r.voyageurs.length || 0 }}</td>
              <td class="bo-nowrap bo-cell-strong">{{ formatPrix(r.prixTotal) }}</td>
              <td><app-status-badge [status]="r.statut"></app-status-badge></td>
              <td>
                <div class="bo-actions">
                  <button
                    *ngIf="r.statut === 'CONFIRMEE'"
                    type="button"
                    class="bo-btn bo-btn--success-soft bo-btn--sm"
                    [disabled]="busy()"
                    (click)="toFinish = r"
                  >
                    Terminer le séjour
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <app-bo-confirm-modal
      [visible]="!!toFinish"
      [title]="'Terminer la réservation #' + (toFinish?.identifiant || '')"
      message="Le séjour sera marqué comme terminé et permettra au voyageur de laisser un avis."
      confirmLabel="Confirmer la fin de séjour"
      [danger]="false"
      [busy]="busy()"
      (confirmed)="terminer()"
      (cancelled)="toFinish = null"
    />
  `,
})
export class ProprietaireReservationsComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly reservationService = inject(ReservationService);
  private readonly notification = inject(NotificationService);

  readonly statuts = STATUT_RESERVATION_OPTIONS;
  readonly formatDate = formatDateFr;
  readonly formatPrix = formatCurrencyTND;

  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly reservations = signal<ReservationResponse[]>([]);

  searchTerm = '';
  filterStatut = '';
  toFinish: ReservationResponse | null = null;

  ngOnInit(): void {
    this.charger();
  }

  charger(): void {
    this.loading.set(true);
    this.error.set('');
    const username = this.auth.getUsername();
    if (!username) {
      this.reservations.set([]);
      this.error.set('Impossible de déterminer le propriétaire connecté.');
      this.loading.set(false);
      return;
    }
    const statut = this.filterStatut ? (this.filterStatut as StatutReservation) : undefined;
    this.reservationService.listerReservations(statut, username).subscribe({
      next: (data) => {
        this.reservations.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(extractErrorMessage(err));
        this.loading.set(false);
      },
    });
  }

  get filteredReservations(): ReservationResponse[] {
    const q = this.searchTerm.trim().toLowerCase();
    if (!q) return this.reservations();
    return this.reservations().filter((r) =>
      `${r.identifiant} ${r.identifiantVoyageur} ${r.identifiantHebergement}`
        .toLowerCase()
        .includes(q)
    );
  }

  terminer(): void {
    if (!this.toFinish) return;
    const cible = this.toFinish;
    this.busy.set(true);
    this.reservationService
      .terminerReservation(cible.identifiant, { motif: 'Séjour terminé par le propriétaire' })
      .subscribe({
        next: (updated) => {
          this.reservations.update((list) =>
            list.map((r) => (r.identifiant === updated.identifiant ? updated : r))
          );
          this.notification.success(`Réservation #${cible.identifiant} marquée comme terminée.`);
          this.toFinish = null;
          this.busy.set(false);
        },
        error: (err) => {
          this.notification.error(extractErrorMessage(err));
          this.toFinish = null;
          this.busy.set(false);
        },
      });
  }
}

