import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';
import { ReservationService } from '../../../core/services/reservation.service';
import { HebergementService } from '../../../core/services/hebergement.service';
import { NotificationService } from '../../../core/services/notification.service';
import {
  ReservationResponse,
  StatutReservation,
} from '../../../shared/models/reservation.model';
import { MaisonResponse } from '../../../shared/models/hebergement.model';
import {
  extractErrorMessage,
  formatCurrencyTND,
} from '../../../shared/utilities/format.utils';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';

@Component({
  selector: 'app-mes-reservations',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    StatusBadgeComponent,
    EmptyStateComponent,
  ],
  template: `
    <div class="page-wrap mb-fade-up">
      <header class="head">
        <div>
          <span class="eyebrow">Séjours</span>
          <h1>Mes réservations</h1>
        </div>
        <div class="head-tools">
          <select [(ngModel)]="statutFilter" (ngModelChange)="loadReservations()">
            <option value="">Tous les statuts</option>
            <option value="CONFIRMEE">Confirmées</option>
            <option value="TERMINEE">Terminées</option>
            <option value="ANNULEE">Annulées</option>
          </select>
          <button
            type="button"
            class="mb-btn-outline"
            *ngIf="reservations.length"
            (click)="exportCsv()"
          >
            <span class="material-symbols-outlined">download</span> CSV
          </button>
        </div>
      </header>

      <!-- Compteurs résumés (style user-trips du template) -->
      <div class="stats-row" *ngIf="reservations.length">
        <div class="stat-pill">
          <strong>{{ countBy('CONFIRMEE') }}</strong>
          <span>Confirmée(s)</span>
        </div>
        <div class="stat-pill">
          <strong>{{ countBy('TERMINEE') }}</strong>
          <span>Terminée(s)</span>
        </div>
        <div class="stat-pill">
          <strong>{{ countBy('ANNULEE') }}</strong>
          <span>Annulée(s)</span>
        </div>
      </div>

      <div *ngIf="loading" class="mb-skeleton" style="height: 220px"></div>

      <app-empty-state
        *ngIf="!loading && errorMessage"
        icon="cloud_off"
        tone="warning"
        title="Erreur de chargement"
        [message]="errorMessage"
        actionLabel="Réessayer"
        (action)="loadReservations()"
      ></app-empty-state>

      <app-empty-state
        *ngIf="!loading && !errorMessage && !reservations.length"
        icon="luggage"
        title="Aucune réservation pour le moment"
        message="Explorez nos maisons d’hôtes en Tunisie pour planifier votre prochain séjour."
      ></app-empty-state>

      <div class="list" *ngIf="!loading && !errorMessage && reservations.length">
        <article class="res-card mb-card" *ngFor="let r of reservations">
          <div class="res-top">
            <div>
              
              <h3>
                <a [routerLink]="['/hebergements', r.identifiantHebergement]">
                  {{ getMaisonName(r.identifiantHebergement) }}
                </a>
              </h3>
              <p class="dates">
                {{ r.dateArrivee | date: 'dd MMM yyyy' }} →
                {{ r.dateDepart | date: 'dd MMM yyyy' }}
                · {{ r.voyageurs.length || 0 }} voyageur{{ (r.voyageurs.length || 0) > 1 ? 's' : '' }}
              </p>
            </div>
            <div class="right-col">
              <app-status-badge [status]="r.statut"></app-status-badge>
              <strong class="price">{{ formatPrice(r.prixTotal) }}</strong>
              <span class="penalite" *ngIf="r.montantPenalite !== null && r.montantPenalite > 0">
                Pénalité : {{ formatPrice(r.montantPenalite) }}
              </span>
            </div>
          </div>

          <div class="res-actions">
            <a [routerLink]="['/hebergements', r.identifiantHebergement]" class="mb-btn-outline">
              Voir l’hébergement
            </a>
            <a
              *ngIf="r.statut === 'CONFIRMEE'"
              routerLink="/prestations"
              [queryParams]="{ sejour: r.identifiant }"
              class="mb-btn-outline"
            >
              Ajouter une prestation
            </a>
            <a
              *ngIf="r.statut === 'TERMINEE'"
              routerLink="/voyageur/avis"
              class="mb-btn-primary"
            >
              Laisser un avis
            </a>
            <button
              *ngIf="r.statut === 'CONFIRMEE'"
              type="button"
              class="mb-btn-danger"
              (click)="openCancel(r)"
            >
              Annuler
            </button>
          </div>
        </article>
      </div>

      <!-- Modale d'annulation -->
      <div class="modal-backdrop" *ngIf="cancelTarget" (click)="cancelTarget = null">
        <div class="modal-box mb-card" (click)="$event.stopPropagation()">
          <h3>Annuler votre séjour à {{ getMaisonName(cancelTarget.identifiantHebergement) }} ?</h3>
          <p>
            L’annulation libère la chambre et annule automatiquement vos prestations futures
            rattachées à ce séjour. Une pénalité peut s’appliquer selon
            la politique choisie.
          </p>
          <textarea
            [(ngModel)]="cancelMotif"
            rows="3"
            placeholder="Motif d’annulation (facultatif)"
          ></textarea>
          <div class="modal-actions">
            <button type="button" class="mb-btn-outline" (click)="cancelTarget = null">
              Fermer
            </button>
            <button
              type="button"
              class="mb-btn-danger"
              [disabled]="cancelling"
              (click)="confirmCancel()"
            >
              {{ cancelling ? 'Annulation…' : 'Confirmer l’annulation' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [
    `
      .page-wrap { display: flex; flex-direction: column; gap: 20px; }
      .head {
        display: flex;
        justify-content: space-between;
        align-items: flex-end;
        flex-wrap: wrap;
        gap: 14px;
        .eyebrow {
          font-size: 12px;
          font-weight: 700;
          text-transform: uppercase;
          color: var(--mb-accent);
        }
        h1 {
          font-family: var(--mb-font-display);
          font-size: 30px;
          color: var(--mb-primary-dark);
          margin-top: 4px;
        }
      }
      .head-tools {
        display: flex;
        gap: 10px;
        select {
          padding: 10px 14px;
          border: 1.5px solid var(--mb-border);
          border-radius: var(--mb-radius-sm);
          background: #fff;
          font-family: inherit;
        }
        .material-symbols-outlined { font-size: 18px; }
      }
      .stats-row {
        display: flex;
        flex-wrap: wrap;
        gap: 12px;
      }
      .stat-pill {
        background: #fff;
        border: 1px solid var(--mb-border);
        border-radius: 12px;
        padding: 12px 18px;
        display: flex;
        align-items: baseline;
        gap: 8px;
        strong { font-size: 20px; color: var(--mb-primary-dark); }
        span { font-size: 13px; color: var(--mb-text-muted); }
      }
      .list { display: flex; flex-direction: column; gap: 16px; }
      .res-card { padding: 20px 22px; display: flex; flex-direction: column; gap: 16px; }
      .res-top {
        display: flex;
        justify-content: space-between;
        gap: 16px;
        flex-wrap: wrap;
        .id-label { font-size: 12px; font-weight: 700; color: var(--mb-text-muted); }
        h3 {
          font-size: 18px;
          margin: 4px 0;
          a {
            color: var(--mb-primary-dark);
            text-decoration: none;
            &:hover { text-decoration: underline; }
          }
        }
        .dates { font-size: 14px; color: var(--mb-text-muted); }
        .right-col {
          display: flex;
          flex-direction: column;
          align-items: flex-end;
          gap: 6px;
          .price { font-size: 20px; color: var(--mb-primary-dark); }
          .penalite { font-size: 12.5px; color: var(--mb-danger); font-weight: 600; }
        }
      }
      .res-actions { display: flex; flex-wrap: wrap; gap: 10px; }
      .modal-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(16, 42, 67, 0.55);
        z-index: 500;
        display: grid;
        place-items: center;
        padding: 20px;
      }
      .modal-box {
        width: 100%;
        max-width: 480px;
        padding: 24px;
        display: flex;
        flex-direction: column;
        gap: 14px;
        h3 { font-size: 20px; color: var(--mb-primary-dark); }
        p { font-size: 14px; line-height: 1.5; color: var(--mb-text-muted); }
        textarea {
          border: 1.5px solid var(--mb-border);
          border-radius: 10px;
          padding: 10px;
          font-family: inherit;
        }
        .modal-actions { display: flex; justify-content: flex-end; gap: 10px; }
      }
    `,
  ],
})
export class MesReservationsComponent implements OnInit {
  private reservationService = inject(ReservationService);
  private hebergementService = inject(HebergementService);
  private notification = inject(NotificationService);

  reservations: ReservationResponse[] = [];
  maisonsMap: Record<number, MaisonResponse> = {};
  statutFilter: StatutReservation | '' = '';
  loading = true;
  errorMessage = '';

  cancelTarget: ReservationResponse | null = null;
  cancelMotif = '';
  cancelling = false;

  ngOnInit(): void {
    this.hebergementService
      .listerMaisons()
      .pipe(catchError(() => of([])))
      .subscribe((maisons) => {
        this.maisonsMap = maisons.reduce<Record<number, MaisonResponse>>((acc, m) => {
          acc[m.id] = m;
          return acc;
        }, {});
      });
    this.loadReservations();
  }

  loadReservations(): void {
    this.loading = true;
    this.errorMessage = '';
    this.reservationService
      .listerReservations(this.statutFilter || undefined)
      .subscribe({
        next: (data) => {
          this.reservations = data;
          this.loading = false;
        },
        error: (err) => {
          this.loading = false;
          this.errorMessage = extractErrorMessage(err);
        },
      });
  }

  getMaisonName(id: number): string {
    return this.maisonsMap[id]?.nom ?? 'Maison d’hôtes';
  }

  countBy(statut: StatutReservation): number {
    return this.reservations.filter((r) => r.statut === statut).length;
  }

  openCancel(r: ReservationResponse): void {
    this.cancelTarget = r;
    this.cancelMotif = '';
  }

  confirmCancel(): void {
    if (!this.cancelTarget) return;
    this.cancelling = true;
    this.reservationService
      .annulerReservation(this.cancelTarget.identifiant, {
        motif: this.cancelMotif.trim() || 'Annulation demandée par le voyageur',
      })
      .subscribe({
        next: () => {
          this.cancelling = false;
          this.cancelTarget = null;
          this.notification.success('Réservation annulée.');
          this.loadReservations();
        },
        error: (err) => {
          this.cancelling = false;
          this.notification.error(extractErrorMessage(err));
        },
      });
  }

  exportCsv(): void {
    const headers = ['Hébergement', 'Arrivée', 'Départ', 'Prix Total (DT)', 'Statut'];
    const rows = this.reservations.map((r) => [
      `"${this.getMaisonName(r.identifiantHebergement)}"`,
      r.dateArrivee,
      r.dateDepart,
      r.prixTotal,
      r.statut,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'mes-reservations-marhabebik.csv';
    link.click();
    URL.revokeObjectURL(url);
  }

  formatPrice(v: number): string {
    return formatCurrencyTND(v);
  }
}
