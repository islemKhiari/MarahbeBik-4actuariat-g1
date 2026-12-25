import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IconDirective } from '@coreui/icons-angular';
import { ReservationService } from '../../../../core/services/reservation.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { ReservationResponse, StatutReservation } from '../../../../shared/models/reservation.model';
import { STATUT_RESERVATION_OPTIONS, formatDateFr } from '../../../../core/config/backoffice.config';
import { extractErrorMessage, formatCurrencyTND } from '../../../../shared/utilities/format.utils';
import { BoPageHeaderComponent } from '../../shared/bo-page-header.component';
import { BoConfirmModalComponent } from '../../shared/confirm-modal.component';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';

@Component({
  selector: 'app-admin-reservations',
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
      title="Réservations (Plateforme)"
      subtitle="Suivi global de l'ensemble des séjours réservés sur MarahbeBik (MS2 Réservation)."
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
          placeholder="Rechercher par ID, voyageur ou hôte…"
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
        <span>Chargement des réservations…</span>
      </div>

      <div class="p-4" *ngIf="!loading() && filteredReservations.length === 0">
        <app-empty-state
          icon="event_busy"
          title="Aucune réservation"
          message="Aucune réservation ne correspond à vos critères."
        />
      </div>

      <div class="bo-table-wrap" *ngIf="!loading() && filteredReservations.length > 0">
        <table class="bo-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Voyageur</th>
              <th>Hôte</th>
              <th>Hébergement / Chambre</th>
              <th>Séjour</th>
              <th>Montant</th>
              <th>Statut</th>
              <th class="text-end">Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let r of filteredReservations">
              <td class="bo-muted">#{{ r.identifiant }}</td>
              <td class="bo-cell-strong">{{ r.identifiantVoyageur }}</td>
              <td><span class="bo-pill">{{ r.identifiantHote }}</span></td>
              <td>
                <div>Maison #{{ r.identifiantHebergement }}</div>
                <div class="bo-cell-sub">Chambre #{{ r.identifiantChambre }} · {{ r.voyageurs.length || 0 }} voy.</div>
              </td>
              <td class="bo-nowrap">
                {{ formatDate(r.dateArrivee) }} → {{ formatDate(r.dateDepart) }}
              </td>
              <td class="bo-nowrap bo-cell-strong">{{ formatPrix(r.prixTotal) }}</td>
              <td><app-status-badge [status]="r.statut"></app-status-badge></td>
              <td>
                <div class="bo-actions">
                  <button
                    *ngIf="r.statut === 'CONFIRMEE'"
                    type="button"
                    class="bo-btn bo-btn--success-soft bo-btn--sm"
                    [disabled]="busy()"
                    (click)="ouvrirAction(r, 'terminer')"
                  >
                    Terminer
                  </button>
                  <button
                    *ngIf="r.statut === 'CONFIRMEE'"
                    type="button"
                    class="bo-btn bo-btn--danger-soft bo-btn--sm"
                    [disabled]="busy()"
                    (click)="ouvrirAction(r, 'annuler')"
                  >
                    Annuler
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <app-bo-confirm-modal
      [visible]="!!pending"
      [title]="pending?.type === 'annuler' ? 'Annuler la réservation #' + pending?.reservation?.identifiant : 'Terminer la réservation #' + pending?.reservation?.identifiant"
      [message]="pending?.type === 'annuler' ? 'La chambre sera libérée et les pénalités éventuelles seront calculées.' : 'Le séjour sera marqué comme terminé et deviendra éligible à un avis.'"
      [confirmLabel]="pending?.type === 'annuler' ? 'Annuler la réservation' : 'Marquer terminée'"
      [danger]="pending?.type === 'annuler'"
      [busy]="busy()"
      (confirmed)="executer()"
      (cancelled)="pending = null"
    />
  `,
})
export class AdminReservationsComponent implements OnInit {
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
  pending: { reservation: ReservationResponse; type: 'annuler' | 'terminer' } | null = null;

  ngOnInit(): void {
    this.charger();
  }

  charger(): void {
    this.loading.set(true);
    this.error.set('');
    const statut = this.filterStatut ? (this.filterStatut as StatutReservation) : undefined;
    this.reservationService.listerReservations(statut).subscribe({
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
      `${r.identifiant} ${r.identifiantVoyageur} ${r.identifiantHote} ${r.identifiantHebergement}`
        .toLowerCase()
        .includes(q)
    );
  }

  ouvrirAction(reservation: ReservationResponse, type: 'annuler' | 'terminer'): void {
    this.pending = { reservation, type };
  }

  executer(): void {
    if (!this.pending) return;
    const { reservation, type } = this.pending;
    this.busy.set(true);
    const req$ =
      type === 'annuler'
        ? this.reservationService.annulerReservation(reservation.identifiant, {
            motif: 'Annulation depuis le back-office administrateur',
          })
        : this.reservationService.terminerReservation(reservation.identifiant, {
            motif: 'Séjour clôturé depuis le back-office administrateur',
          });

    req$.subscribe({
      next: (updated) => {
        this.reservations.update((list) =>
          list.map((r) => (r.identifiant === updated.identifiant ? updated : r))
        );
        this.notification.success(
          type === 'annuler'
            ? `Réservation #${reservation.identifiant} annulée.`
            : `Réservation #${reservation.identifiant} marquée comme terminée.`
        );
        this.pending = null;
        this.busy.set(false);
      },
      error: (err) => {
        this.notification.error(extractErrorMessage(err));
        this.pending = null;
        this.busy.set(false);
      },
    });
  }
}

