import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { HebergementService } from '../../../core/services/hebergement.service';
import { AvisService } from '../../../core/services/avis.service';
import { AuthService } from '../../../core/auth/auth.service';
import {
  MaisonResponse,
  MaisonSearchFilter,
} from '../../../shared/models/hebergement.model';
import {
  TUNISIAN_DESTINATIONS,
  extractErrorMessage,
} from '../../../shared/utilities/format.utils';
import { StayCardComponent } from '../../../shared/components/stay-card/stay-card.component';
import { SkeletonGridComponent } from '../../../shared/components/skeleton-grid/skeleton-grid.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';

@Component({
  selector: 'app-hebergements-list',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    StayCardComponent,
    SkeletonGridComponent,
    EmptyStateComponent,
  ],
  template: `
    <section class="catalogue-page">
      <div class="catalogue-head">
        <div>
          <span class="eyebrow">Hébergements</span>
          <h1>Maisons d’hôtes en Tunisie</h1>
          <p *ngIf="!loading && !errorMessage">
            {{ maisons.length }} hébergement{{ maisons.length > 1 ? 's' : '' }} disponible{{ maisons.length > 1 ? 's' : '' }}
          </p>
        </div>

        <form class="filter-bar" (ngSubmit)="applyFilters()">
          <input
            type="text"
            [(ngModel)]="filter.ville"
            name="ville"
            placeholder="Ville (Tunis, Djerba…)"
          />
          <input
            type="number"
            min="1"
            max="20"
            [(ngModel)]="filter.capacite"
            name="capacite"
            placeholder="Capacité min"
          />
          <input
            type="number"
            min="0"
            [(ngModel)]="filter.budgetMax"
            name="budgetMax"
            placeholder="Budget max (DT)"
          />
          <button type="submit" class="mb-btn-primary">Filtrer</button>
          <button
            type="button"
            class="mb-btn-outline"
            *ngIf="hasActiveFilters"
            (click)="resetFilters()"
          >
            Réinitialiser
          </button>
        </form>
      </div>

      <!-- Barre de filtres rapides par ville (inspirée de stay-filter du template) -->
      <div class="city-pills">
        <button
          type="button"
          class="pill"
          [class.active]="!filter.ville"
          (click)="selectVille('')"
        >
          <span class="material-symbols-outlined">public</span>
          Toutes
        </button>
        <button
          type="button"
          class="pill"
          *ngFor="let dest of destinations"
          [class.active]="filter.ville?.toLowerCase() === dest.name.toLowerCase()"
          (click)="selectVille(dest.name)"
        >
          <span class="material-symbols-outlined">location_on</span>
          {{ dest.name }}
        </button>
      </div>

      <app-skeleton-grid *ngIf="loading" [count]="8"></app-skeleton-grid>

      <app-empty-state
        *ngIf="!loading && needsAuth"
        icon="lock"
        tone="warning"
        title="Découvrez nos maisons d’hôtes"
        message="Connectez-vous pour découvrir les hébergements disponibles."
        actionLabel="Se connecter"
        (action)="auth.login()"
      ></app-empty-state>

      <app-empty-state
        *ngIf="!loading && !needsAuth && errorMessage"
        icon="cloud_off"
        tone="warning"
        title="Impossible de charger les hébergements"
        [message]="errorMessage"
        actionLabel="Réessayer"
        (action)="loadMaisons()"
      ></app-empty-state>

      <app-empty-state
        *ngIf="!loading && !needsAuth && !errorMessage && maisons.length === 0"
        icon="search_off"
        title="Aucun hébergement trouvé"
        message="Essayez d’élargir votre budget maximum ou de choisir une autre destination tunisienne."
        actionLabel="Voir tous les hébergements"
        (action)="resetFilters()"
      ></app-empty-state>

      <div class="stays-grid" *ngIf="!loading && !needsAuth && !errorMessage && maisons.length">
        <app-stay-card
          *ngFor="let m of maisons"
          [maison]="m"
          [moyenneNote]="moyennes[m.id] ?? null"
        ></app-stay-card>
      </div>
    </section>
  `,
  styles: [
    `
      .catalogue-page {
        max-width: 1440px;
        margin: 0 auto;
        padding: 32px 24px 48px;
        @media (max-width: 640px) {
          padding: 20px 16px 40px;
        }
      }
      .catalogue-head {
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        align-items: flex-end;
        gap: 20px;
        margin-bottom: 22px;

        .eyebrow {
          font-size: 12px;
          font-weight: 700;
          color: var(--mb-accent);
          text-transform: uppercase;
          letter-spacing: 0.8px;
        }
        h1 {
          font-family: var(--mb-font-display);
          font-size: clamp(26px, 3vw, 36px);
          color: var(--mb-primary-dark);
          margin-top: 4px;
        }
        p {
          font-size: 14px;
          color: var(--mb-text-muted);
          margin-top: 4px;
        }
      }
      .filter-bar {
        display: flex;
        flex-wrap: wrap;
        gap: 10px;

        input {
          padding: 10px 14px;
          border: 1.5px solid var(--mb-border);
          border-radius: var(--mb-radius-sm);
          font-size: 14px;
          font-family: inherit;
          width: 165px;
          background: #fff;

          &:focus {
            outline: none;
            border-color: var(--mb-primary);
          }

          @media (max-width: 600px) {
            width: 100%;
          }
        }
      }
      .city-pills {
        display: flex;
        gap: 10px;
        overflow-x: auto;
        padding: 8px 0 22px;
        margin-bottom: 12px;
        border-bottom: 1px solid var(--mb-border);

        .pill {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 9px 16px;
          border-radius: 999px;
          border: 1.5px solid var(--mb-border);
          background: #fff;
          color: var(--mb-text-muted);
          font-size: 13.5px;
          font-weight: 600;
          cursor: pointer;
          white-space: nowrap;
          font-family: inherit;
          transition: all 0.18s ease;

          .material-symbols-outlined {
            font-size: 17px;
          }

          &:hover {
            border-color: var(--mb-primary);
            color: var(--mb-primary-dark);
          }

          &.active {
            background: var(--mb-primary);
            border-color: var(--mb-primary);
            color: #fff;
          }
        }
      }
      .stays-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(270px, 1fr));
        gap: 30px 24px;
      }
    `,
  ],
})
export class HebergementsListComponent implements OnInit {
  private hebergementService = inject(HebergementService);
  private avisService = inject(AvisService);
  private route = inject(ActivatedRoute);
  readonly auth = inject(AuthService);

  destinations = TUNISIAN_DESTINATIONS;
  filter: MaisonSearchFilter = { ville: '', capacite: null, budgetMax: null };

  maisons: MaisonResponse[] = [];
  moyennes: Partial<Record<number, number>> = {};
  loading = true;
  errorMessage = '';
  needsAuth = false;

  get hasActiveFilters(): boolean {
    return Boolean(this.filter.ville?.trim() || this.filter.capacite || this.filter.budgetMax);
  }

  ngOnInit(): void {
    this.route.queryParams.subscribe((params) => {
      if (params['ville']) this.filter.ville = params['ville'];
      if (params['capacite']) this.filter.capacite = Number(params['capacite']);
      if (params['budgetMax']) this.filter.budgetMax = Number(params['budgetMax']);
      this.loadMaisons();
    });
  }

  loadMaisons(): void {
    this.loading = true;
    this.errorMessage = '';
    this.needsAuth = false;

    this.hebergementService.listerMaisons(this.filter).subscribe({
      next: (data) => {
        this.maisons = data;
        this.loading = false;
        this.loadRatings(data);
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

  private loadRatings(maisons: MaisonResponse[]): void {
    if (!maisons.length) return;
    const calls = maisons.reduce<Record<number, any>>((acc, m) => {
      acc[m.id] = this.avisService
        .getMoyenneMaison(m.id)
        .pipe(catchError(() => of(0)));
      return acc;
    }, {});
    forkJoin(calls).subscribe((result) => {
      this.moyennes = result as Record<number, number>;
    });
  }

  applyFilters(): void {
    this.loadMaisons();
  }

  selectVille(ville: string): void {
    this.filter.ville = ville;
    this.loadMaisons();
  }

  resetFilters(): void {
    this.filter = { ville: '', capacite: null, budgetMax: null };
    this.loadMaisons();
  }
}
