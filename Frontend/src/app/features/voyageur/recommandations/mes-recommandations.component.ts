import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { RecommandationService } from '../../../core/services/recommandation.service';
import { HebergementService } from '../../../core/services/hebergement.service';
import { AuthService } from '../../../core/auth/auth.service';
import { RecommandationResponse } from '../../../shared/models/recommandation.model';
import { MaisonResponse } from '../../../shared/models/hebergement.model';
import { extractErrorMessage } from '../../../shared/utilities/format.utils';
import { StayCardComponent } from '../../../shared/components/stay-card/stay-card.component';
import { SkeletonGridComponent } from '../../../shared/components/skeleton-grid/skeleton-grid.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';

interface EnrichedReco {
  reco: RecommandationResponse;
  maison: MaisonResponse | null;
}

@Component({
  selector: 'app-mes-recommandations',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    StayCardComponent,
    SkeletonGridComponent,
    EmptyStateComponent,
  ],
  template: `
    <div class="page-wrap mb-fade-up">
      <header class="head">
        <div>
          <span class="eyebrow">Recommandations personnalisées</span>
          <h1>Sélection pour vous</h1>
          <p>Hébergements recommandés selon vos préférences et classés par score global.</p>
        </div>
        <div class="head-actions">
          <button type="button" class="mb-btn-outline" (click)="generer()" [disabled]="generating">
            <span class="material-symbols-outlined" style="font-size:18px;vertical-align:-3px;">auto_awesome</span>
            {{ generating ? 'Génération…' : 'Générer mes recommandations' }}
          </button>
          <a routerLink="/voyageur/preferences" class="mb-btn-outline">
            Gérer mes préférences
          </a>
        </div>
      </header>

      <div class="info-banner">
        <span class="material-symbols-outlined">info</span>
        <p>
          Ajustez vos préférences pour préciser les destinations et le budget qui vous intéressent.
        </p>
      </div>

      <app-skeleton-grid *ngIf="loading" [count]="4"></app-skeleton-grid>

      <app-empty-state
        *ngIf="!loading && errorMessage"
        icon="cloud_off"
        tone="warning"
        title="Suggestions momentanément indisponibles"
        [message]="errorMessage"
        actionLabel="Réessayer"
        (action)="load()"
      ></app-empty-state>

      <app-empty-state
        *ngIf="!loading && !errorMessage && !items.length"
        icon="auto_awesome"
        title="Aucune recommandation disponible pour le moment"
        message="Indiquez vos préférences de voyage pour préparer vos prochaines découvertes."
      ></app-empty-state>

      <div class="reco-grid" *ngIf="!loading && !errorMessage && items.length">
        <div class="reco-item" *ngFor="let item of items">
          <app-stay-card
            *ngIf="item.maison; else fallbackCard"
            [maison]="item.maison"
            [recommendationScore]="item.reco.scoreGlobal"
          ></app-stay-card>

          <ng-template #fallbackCard>
            <article class="fallback mb-card">
              <span class="score">Score : {{ item.reco.scoreGlobal | number: '1.0-2' }}</span>
              <h3>Maison d’hôtes</h3>
              <p>Les informations de cette maison sont momentanément indisponibles.</p>
              <a [routerLink]="['/hebergements', item.reco.hebergementId]" class="mb-btn-outline">
                Ouvrir
              </a>
            </article>
          </ng-template>

          <small class="gen-date">
            Générée le {{ item.reco.dateGeneration | date: 'dd MMM yyyy · HH:mm' }}
          </small>

          <button
            type="button"
            class="why-btn"
            (click)="expliquer(item.reco.idRecommendation)"
            [disabled]="expliquantId === item.reco.idRecommendation"
          >
            <span class="material-symbols-outlined" style="font-size:16px;vertical-align:-3px;">psychology</span>
            {{ expliquantId === item.reco.idRecommendation ? 'Analyse…' : 'Pourquoi cette recommandation ?' }}
          </button>

          <p class="explication" *ngIf="explications[item.reco.idRecommendation]">
            {{ explications[item.reco.idRecommendation] }}
          </p>
        </div>
      </div>
    </div>
  `,
  styles: [
    `
      .page-wrap { display: flex; flex-direction: column; gap: 22px; }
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
        p { font-size: 14.5px; color: var(--mb-text-muted); margin-top: 4px; }
      }
      .info-banner {
        display: flex;
        gap: 12px;
        align-items: flex-start;
        background: var(--mb-primary-light);
        color: var(--mb-primary-dark);
        padding: 14px 16px;
        border-radius: 12px;
        font-size: 13.5px;
        line-height: 1.5;
        .material-symbols-outlined { font-size: 20px; flex-shrink: 0; }
      }
      .reco-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(270px, 1fr));
        gap: 28px 24px;
      }
      .reco-item {
        display: flex;
        flex-direction: column;
        gap: 8px;
        .gen-date {
          font-size: 12px;
          color: var(--mb-text-muted);
        }
      }
      .head-actions {
        display: flex;
        gap: 10px;
        flex-wrap: wrap;
      }
      .why-btn {
        align-self: flex-start;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        border: 1px solid var(--mb-primary);
        background: transparent;
        color: var(--mb-primary-dark);
        font-size: 12.5px;
        font-weight: 600;
        padding: 6px 12px;
        border-radius: 999px;
        cursor: pointer;
        transition: background 0.15s ease;
        &:hover:not(:disabled) { background: var(--mb-primary-light); }
        &:disabled { opacity: 0.6; cursor: wait; }
      }
      .explication {
        font-size: 13px;
        line-height: 1.55;
        color: var(--mb-text-muted);
        background: var(--mb-surface-alt, #f8f9fa);
        border-left: 3px solid var(--mb-accent);
        padding: 10px 12px;
        border-radius: 0 8px 8px 0;
        margin: 0;
      }
      .fallback {
        padding: 20px;
        display: flex;
        flex-direction: column;
        gap: 10px;
        .score {
          align-self: flex-start;
          background: var(--mb-primary-light);
          color: var(--mb-primary-dark);
          font-size: 12px;
          font-weight: 700;
          padding: 4px 10px;
          border-radius: 999px;
        }
      }
    `,
  ],
})
export class MesRecommandationsComponent implements OnInit {
  private recoService = inject(RecommandationService);
  private hebergementService = inject(HebergementService);
  private auth = inject(AuthService);

  items: EnrichedReco[] = [];
  loading = true;
  errorMessage = '';
  generating = false;
  expliquantId: number | null = null;
  explications: Record<number, string> = {};

  ngOnInit(): void {
    this.load();
  }

  generer(): void {
    const username = this.auth.getUsername();
    if (!username || this.generating) return;
    this.generating = true;
    this.errorMessage = '';
    this.recoService.genererRecommandations(username).subscribe({
      next: () => {
        this.generating = false;
        this.explications = {};
        this.load();
      },
      error: (err) => {
        this.generating = false;
        this.errorMessage = extractErrorMessage(err);
      },
    });
  }

  expliquer(id: number): void {
    if (this.expliquantId !== null) return;
    this.expliquantId = id;
    this.recoService.expliquerRecommandation(id).subscribe({
      next: (res) => {
        this.explications[id] = res.explication;
        this.expliquantId = null;
      },
      error: (err) => {
        this.expliquantId = null;
        this.errorMessage = extractErrorMessage(err);
      },
    });
  }

  load(): void {
    const username = this.auth.getUsername();
    this.loading = true;
    this.errorMessage = '';

    forkJoin({
      recos: this.recoService.listerRecommandationsVoyageur(username),
      maisons: this.hebergementService.listerMaisons().pipe(catchError(() => of([]))),
    }).subscribe({
      next: ({ recos, maisons }) => {
        const maisonsMap = maisons.reduce<Record<number, MaisonResponse>>((acc, m) => {
          acc[m.id] = m;
          return acc;
        }, {});

        this.items = recos
          .sort((a, b) => Number(b.scoreGlobal) - Number(a.scoreGlobal))
          .map((reco) => ({
            reco,
            maison: maisonsMap[reco.hebergementId] ?? null,
          }));
        this.loading = false;
      },
      error: (err) => {
        this.loading = false;
        this.errorMessage = extractErrorMessage(err);
      },
    });
  }
}
