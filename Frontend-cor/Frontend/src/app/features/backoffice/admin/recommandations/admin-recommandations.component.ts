import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { IconDirective } from '@coreui/icons-angular';
import { RecommandationService } from '../../../../core/services/recommandation.service';
import { NotificationService } from '../../../../core/services/notification.service';
import {
  PreferenceResponse,
  RecommandationResponse,
} from '../../../../shared/models/recommandation.model';
import { formatDateFr } from '../../../../core/config/backoffice.config';
import { extractErrorMessage, formatCurrencyTND } from '../../../../shared/utilities/format.utils';
import { BoPageHeaderComponent } from '../../shared/bo-page-header.component';
import { BoConfirmModalComponent } from '../../shared/confirm-modal.component';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';

@Component({
  selector: 'app-admin-recommandations',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    IconDirective,
    BoPageHeaderComponent,
    BoConfirmModalComponent,
    EmptyStateComponent,
  ],
  template: `
    <app-bo-page-header
      title="Recommandations & Préférences"
      subtitle="Module réservé à l'administration : aucune relation propriétaire directe n'existe dans MS5 Recommandation."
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
      <button type="button" class="bo-tab" [class.active]="tab() === 'recos'" (click)="tab.set('recos')">
        Recommandations ({{ recommandations().length }})
      </button>
      <button type="button" class="bo-tab" [class.active]="tab() === 'prefs'" (click)="tab.set('prefs')">
        Préférences voyageurs ({{ preferences().length }})
      </button>
    </div>

    <div class="bo-card" *ngIf="tab() === 'recos'">
      <div class="bo-toolbar">
        <input
          type="search"
          class="bo-input"
          [(ngModel)]="searchTerm"
          placeholder="Rechercher par voyageur ou ID hébergement…"
          aria-label="Rechercher une recommandation"
        />
      </div>

      <div class="bo-loading" *ngIf="loading()">
        <div class="bo-spinner"></div>
      </div>

      <div class="p-4" *ngIf="!loading() && filteredRecos.length === 0">
        <app-empty-state
          icon="auto_awesome"
          title="Aucune recommandation"
          message="Aucune recommandation enregistrée dans MS5."
        />
      </div>

      <div class="bo-table-wrap" *ngIf="!loading() && filteredRecos.length > 0">
        <table class="bo-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Voyageur</th>
              <th>Hébergement</th>
              <th>Préférence</th>
              <th>Score global</th>
              <th>Générée le</th>
              <th class="text-end">Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let r of filteredRecos">
              <td class="bo-muted">#{{ r.idRecommendation }}</td>
              <td class="bo-cell-strong">{{ r.voyageurId }}</td>
              <td>Maison #{{ r.hebergementId }}</td>
              <td>Préf. #{{ r.idPreference }}</td>
              <td><span class="bo-pill bo-pill--active">{{ r.scoreGlobal }}</span></td>
              <td class="bo-nowrap bo-muted">{{ formatDate(r.dateGeneration, true) }}</td>
              <td>
                <div class="bo-actions">
                  <button
                    type="button"
                    class="bo-btn bo-btn--danger-soft bo-btn--sm"
                    (click)="toDelete = r"
                    title="Supprimer"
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

    <div class="bo-card" *ngIf="tab() === 'prefs'">
      <div class="bo-loading" *ngIf="loading()">
        <div class="bo-spinner"></div>
      </div>

      <div class="p-4" *ngIf="!loading() && preferences().length === 0">
        <app-empty-state
          icon="tune"
          title="Aucune préférence"
          message="Aucune préférence voyageur enregistrée."
        />
      </div>

      <div class="bo-table-wrap" *ngIf="!loading() && preferences().length > 0">
        <table class="bo-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Voyageur</th>
              <th>Destination</th>
              <th>Type</th>
              <th>Budget</th>
              <th>Nb recos</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let p of preferences()">
              <td class="bo-muted">#{{ p.idPreference }}</td>
              <td class="bo-cell-strong">{{ p.voyageurId }}</td>
              <td>{{ p.destination }}</td>
              <td><span class="bo-pill">{{ p.typeHebergement }}</span></td>
              <td class="bo-nowrap">{{ formatPrix(p.budgetMin) }} – {{ formatPrix(p.budgetMax) }}</td>
              <td>{{ p.recommandationIds.length || 0 }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <app-bo-confirm-modal
      [visible]="!!toDelete"
      [title]="'Supprimer la recommandation #' + (toDelete?.idRecommendation || '')"
      message="Cette action supprimera définitivement cette recommandation de MS5."
      confirmLabel="Supprimer"
      [busy]="busy()"
      (confirmed)="supprimer()"
      (cancelled)="toDelete = null"
    />
  `,
})
export class AdminRecommandationsComponent implements OnInit {
  private readonly api = inject(RecommandationService);
  private readonly notification = inject(NotificationService);

  readonly formatDate = formatDateFr;
  readonly formatPrix = formatCurrencyTND;

  readonly tab = signal<'recos' | 'prefs'>('recos');
  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly recommandations = signal<RecommandationResponse[]>([]);
  readonly preferences = signal<PreferenceResponse[]>([]);

  searchTerm = '';
  toDelete: RecommandationResponse | null = null;

  ngOnInit(): void {
    this.charger();
  }

  charger(): void {
    this.loading.set(true);
    this.error.set('');
    forkJoin({
      recos: this.api.listerRecommandations(),
      prefs: this.api.listerPreferences().pipe(catchError(() => of([]))),
    }).subscribe({
      next: ({ recos, prefs }) => {
        this.recommandations.set(recos);
        this.preferences.set(prefs);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(extractErrorMessage(err));
        this.loading.set(false);
      },
    });
  }

  get filteredRecos(): RecommandationResponse[] {
    const q = this.searchTerm.trim().toLowerCase();
    if (!q) return this.recommandations();
    return this.recommandations().filter((r) =>
      `${r.idRecommendation} ${r.voyageurId} ${r.hebergementId}`.toLowerCase().includes(q)
    );
  }

  supprimer(): void {
    if (!this.toDelete) return;
    const cible = this.toDelete;
    this.busy.set(true);
    this.api.supprimerRecommandation(cible.idRecommendation).subscribe({
      next: () => {
        this.recommandations.update((list) =>
          list.filter((r) => r.idRecommendation !== cible.idRecommendation)
        );
        this.notification.success(`Recommandation #${cible.idRecommendation} supprimée.`);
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

