import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { IconDirective } from '@coreui/icons-angular';
import { PrestationService } from '../../../../core/services/prestation.service';
import { NotificationService } from '../../../../core/services/notification.service';
import {
  CATEGORIES_PRESTATION,
  PrestationDTO,
  ReservationPrestationDTO,
  getCategorieMeta,
} from '../../../../shared/models/prestation.model';
import { formatDateFr } from '../../../../core/config/backoffice.config';
import { extractErrorMessage, formatCurrencyTND } from '../../../../shared/utilities/format.utils';
import { BoPageHeaderComponent } from '../../shared/bo-page-header.component';
import { BoConfirmModalComponent } from '../../shared/confirm-modal.component';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';

@Component({
  selector: 'app-admin-prestations',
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
      title="Prestations (Plateforme)"
      subtitle="Supervision des prestations touristiques actives et de leurs réservations (MS3 Prestations)."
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

    <div class="bo-tabs mb-3">
      <button type="button" class="bo-tab" [class.active]="tab() === 'offres'" (click)="tab.set('offres')">
        Prestations ({{ prestations().length }})
      </button>
      <button type="button" class="bo-tab" [class.active]="tab() === 'reservations'" (click)="tab.set('reservations')">
        Réservations ({{ reservations().length }})
      </button>
    </div>

    <div class="bo-card" *ngIf="tab() === 'offres'">
      <div class="bo-toolbar">
        <input
          type="search"
          class="bo-input"
          [(ngModel)]="searchTerm"
          placeholder="Rechercher une prestation…"
          aria-label="Rechercher une prestation"
        />
        <select class="bo-select" [(ngModel)]="filterCategorie" aria-label="Filtrer par catégorie">
          <option value="">Toutes les catégories</option>
          <option *ngFor="let c of categories" [value]="c.value">{{ c.label }}</option>
        </select>
      </div>

      <div class="bo-loading" *ngIf="loading()">
        <div class="bo-spinner"></div>
        <span>Chargement des prestations…</span>
      </div>

      <div class="p-4" *ngIf="!loading() && filteredPrestations.length === 0">
        <app-empty-state
          icon="explore"
          title="Aucune prestation"
          message="Aucune prestation active ne correspond à vos filtres."
        />
      </div>

      <div class="bo-table-wrap" *ngIf="!loading() && filteredPrestations.length > 0">
        <table class="bo-table">
          <thead>
            <tr>
              <th>Titre</th>
              <th>Catégorie</th>
              <th>Hébergement</th>
              <th>Prix</th>
              <th>Capacité</th>
              <th>Prochain créneau</th>
              <th class="text-end">Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let p of filteredPrestations">
              <td>
                <div class="bo-cell-strong">{{ p.titre }}</div>
                <div class="bo-cell-sub">#{{ p.id }}</div>
              </td>
              <td><span class="bo-pill">{{ categorieLabel(p.categorie) }}</span></td>
              <td>Maison #{{ p.hebergementId }}</td>
              <td class="bo-nowrap bo-cell-strong">{{ formatPrix(p.prix) }}</td>
              <td>{{ p.capaciteMax }} pl.</td>
              <td class="bo-nowrap bo-muted">{{ formatDate(p.date, true) }}</td>
              <td>
                <div class="bo-actions">
                  <button
                    type="button"
                    class="bo-btn bo-btn--danger-soft bo-btn--sm"
                    (click)="toDelete = p"
                    title="Supprimer la prestation"
                  >
                    <svg cIcon name="cil-trash" size="sm"></svg>
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div class="bo-card" *ngIf="tab() === 'reservations'">
      <div class="bo-loading" *ngIf="loading()">
        <div class="bo-spinner"></div>
      </div>

      <div class="p-4" *ngIf="!loading() && reservations().length === 0">
        <app-empty-state
          icon="confirmation_number"
          title="Aucune réservation de prestation"
          message="Les réservations effectuées par les voyageurs apparaîtront ici."
        />
      </div>

      <div class="bo-table-wrap" *ngIf="!loading() && reservations().length > 0">
        <table class="bo-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Prestation</th>
              <th>Voyageur</th>
              <th>Places</th>
              <th>Créneau</th>
              <th>Total</th>
              <th>Statut</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let r of reservations()">
              <td class="bo-muted">#{{ r.id }}</td>
              <td class="bo-cell-strong">{{ r.titre }}</td>
              <td>{{ r.nomVoyageur || '—' }}</td>
              <td>{{ r.nombrePlaces }}</td>
              <td class="bo-nowrap bo-muted">{{ formatDate(r.creneau, true) }}</td>
              <td class="bo-nowrap bo-cell-strong">{{ formatPrix(r.prixTotal) }}</td>
              <td><app-status-badge [status]="r.statut"></app-status-badge></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <app-bo-confirm-modal
      [visible]="!!toDelete"
      [title]="'Supprimer « ' + (toDelete?.titre || '') + ' »'"
      message="Cette prestation sera supprimée si aucune réservation n'y est rattachée."
      confirmLabel="Supprimer"
      [busy]="busy()"
      (confirmed)="supprimer()"
      (cancelled)="toDelete = null"
    />
  `,
})
export class AdminPrestationsComponent implements OnInit {
  private readonly api = inject(PrestationService);
  private readonly notification = inject(NotificationService);

  readonly categories = CATEGORIES_PRESTATION;
  readonly formatDate = formatDateFr;
  readonly formatPrix = formatCurrencyTND;

  readonly tab = signal<'offres' | 'reservations'>('offres');
  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly prestations = signal<PrestationDTO[]>([]);
  readonly reservations = signal<ReservationPrestationDTO[]>([]);

  searchTerm = '';
  filterCategorie = '';
  toDelete: PrestationDTO | null = null;

  ngOnInit(): void {
    this.charger();
  }

  charger(): void {
    this.loading.set(true);
    this.error.set('');
    forkJoin({
      offres: this.api.listerPrestations(),
      reservations: this.api.listerToutesReservationsPrestations().pipe(catchError(() => of([]))),
    }).subscribe({
      next: ({ offres, reservations }) => {
        this.prestations.set(offres);
        this.reservations.set(reservations);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(extractErrorMessage(err));
        this.loading.set(false);
      },
    });
  }

  categorieLabel(cat: string): string {
    return getCategorieMeta(cat).label;
  }

  get filteredPrestations(): PrestationDTO[] {
    const q = this.searchTerm.trim().toLowerCase();
    return this.prestations().filter((p) => {
      if (this.filterCategorie && p.categorie !== this.filterCategorie) return false;
      if (q) {
        const hay = `${p.titre} ${p.description ?? ''} ${p.hebergementId}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  supprimer(): void {
    if (!this.toDelete) return;
    const cible = this.toDelete;
    this.busy.set(true);
    this.api.supprimer(cible.id).subscribe({
      next: () => {
        this.prestations.update((list) => list.filter((p) => p.id !== cible.id));
        this.notification.success(`Prestation « ${cible.titre} » supprimée.`);
        this.toDelete = null;
        this.busy.set(false);
      },
      error: (err) => {
        this.notification.error(
          err?.status === 409
            ? 'Cette prestation a déjà des réservations et ne peut pas être supprimée.'
            : extractErrorMessage(err)
        );
        this.toDelete = null;
        this.busy.set(false);
      },
    });
  }
}

