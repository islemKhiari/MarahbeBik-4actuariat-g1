import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { IconDirective } from '@coreui/icons-angular';
import { HebergementService } from '../../../../core/services/hebergement.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { MaisonResponse } from '../../../../shared/models/hebergement.model';
import {
  FALLBACK_STAY_IMAGE,
  extractErrorMessage,
  formatCurrencyTND,
} from '../../../../shared/utilities/format.utils';
import { BoPageHeaderComponent } from '../../shared/bo-page-header.component';
import { BoConfirmModalComponent } from '../../shared/confirm-modal.component';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';

@Component({
  selector: 'app-admin-hebergements',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    IconDirective,
    BoPageHeaderComponent,
    BoConfirmModalComponent,
    EmptyStateComponent,
  ],
  template: `
    <app-bo-page-header
      title="Hébergements (Plateforme)"
      subtitle="Supervision de toutes les maisons d'hôtes et chambres publiées par l'ensemble des propriétaires (MS1)."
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
          placeholder="Rechercher par nom, ville, adresse ou propriétaire…"
          aria-label="Rechercher un hébergement"
        />
        <select class="bo-select" [(ngModel)]="filterVille" aria-label="Filtrer par ville">
          <option value="">Toutes les villes</option>
          <option *ngFor="let v of villes" [value]="v">{{ v }}</option>
        </select>
      </div>

      <div class="bo-loading" *ngIf="loading()">
        <div class="bo-spinner"></div>
        <span>Chargement des hébergements…</span>
      </div>

      <div class="p-4" *ngIf="!loading() && filteredMaisons.length === 0">
        <app-empty-state
          icon="home_work"
          title="Aucun hébergement"
          message="Aucune maison d'hôtes ne correspond à votre recherche."
        />
      </div>

      <div class="bo-table-wrap" *ngIf="!loading() && filteredMaisons.length > 0">
        <table class="bo-table">
          <thead>
            <tr>
              <th>Hébergement</th>
              <th>Ville & Adresse</th>
              <th>Propriétaire</th>
              <th>Chambres</th>
              <th>Tarif min.</th>
              <th class="text-end">Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let m of filteredMaisons">
              <td>
                <div style="display:flex;align-items:center;gap:12px;">
                  <img
                    class="bo-thumb"
                    [src]="m.photos[0] || fallbackImg"
                    [alt]="m.nom"
                  />
                  <div>
                    <div class="bo-cell-strong">{{ m.nom }}</div>
                    <div class="bo-cell-sub">ID #{{ m.id }}</div>
                  </div>
                </div>
              </td>
              <td>
                <div>{{ m.ville }}</div>
                <div class="bo-cell-sub">{{ m.adresse }}</div>
              </td>
              <td>
                <span class="bo-pill">{{ m.proprietaireId }}</span>
              </td>
              <td>{{ m.chambres.length || 0 }} chambre(s)</td>
              <td class="bo-nowrap bo-cell-strong">
                {{ getPrixMin(m) !== null ? formatPrix(getPrixMin(m)) : '—' }}
              </td>
              <td>
                <div class="bo-actions">
                  <a
                    [routerLink]="['/hebergements', m.id]"
                    class="bo-btn bo-btn--outline bo-btn--sm"
                    target="_blank"
                    rel="noopener"
                  >
                    Voir la fiche
                  </a>
                  <button
                    type="button"
                    class="bo-btn bo-btn--danger-soft bo-btn--sm"
                    (click)="demanderSuppression(m)"
                    title="Supprimer l'hébergement"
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

    <app-bo-confirm-modal
      [visible]="!!toDelete"
      [title]="'Supprimer « ' + (toDelete?.nom || '') + ' »'"
      message="Cette action supprimera définitivement l'hébergement et toutes ses chambres associées."
      confirmLabel="Supprimer"
      [busy]="busy()"
      (confirmed)="supprimer()"
      (cancelled)="toDelete = null"
    />
  `,
})
export class AdminHebergementsComponent implements OnInit {
  private readonly hebergementService = inject(HebergementService);
  private readonly notification = inject(NotificationService);

  readonly fallbackImg = FALLBACK_STAY_IMAGE;
  readonly formatPrix = formatCurrencyTND;

  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly maisons = signal<MaisonResponse[]>([]);

  searchTerm = '';
  filterVille = '';
  toDelete: MaisonResponse | null = null;

  ngOnInit(): void {
    this.charger();
  }

  charger(): void {
    this.loading.set(true);
    this.error.set('');
    this.hebergementService.listerMaisons().subscribe({
      next: (data) => {
        this.maisons.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(extractErrorMessage(err));
        this.loading.set(false);
      },
    });
  }

  get villes(): string[] {
    return [...new Set(this.maisons().map((m) => m.ville).filter(Boolean))].sort();
  }

  get filteredMaisons(): MaisonResponse[] {
    const q = this.searchTerm.trim().toLowerCase();
    return this.maisons().filter((m) => {
      if (this.filterVille && m.ville !== this.filterVille) return false;
      if (q) {
        const hay = `${m.nom} ${m.ville} ${m.adresse} ${m.proprietaireId}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  getPrixMin(m: MaisonResponse): number | null {
    return this.hebergementService.getPrixMinimum(m);
  }

  demanderSuppression(m: MaisonResponse): void {
    this.toDelete = m;
  }

  supprimer(): void {
    if (!this.toDelete) return;
    const cible = this.toDelete;
    this.busy.set(true);
    this.hebergementService.supprimerMaison(cible.id).subscribe({
      next: () => {
        this.maisons.update((list) => list.filter((m) => m.id !== cible.id));
        this.notification.success(`Hébergement « ${cible.nom} » supprimé.`);
        this.toDelete = null;
        this.busy.set(false);
      },
      error: (err) => {
        this.notification.error(extractErrorMessage(err));
        this.toDelete = null;
        this.busy.set(false);
      },
    });
  }
}

