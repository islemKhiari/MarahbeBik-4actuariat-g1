import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize, forkJoin, Subscription, tap, timeout } from 'rxjs';
import { PrestationService } from '../../../core/services/prestation.service';
import { HebergementService } from '../../../core/services/hebergement.service';
import { AuthService } from '../../../core/auth/auth.service';
import {
  CATEGORIES_PRESTATION,
  CategoriePrestation,
  PrestationDTO,
} from '../../../shared/models/prestation.model';
import { MaisonResponse } from '../../../shared/models/hebergement.model';
import { dateCatalogue, horairesConnus, messagePrestation, prochain } from '../../../shared/utilities/prestations';
import { PrestationCardComponent } from '../../../shared/components/prestation-card/prestation-card.component';
import { SkeletonGridComponent } from '../../../shared/components/skeleton-grid/skeleton-grid.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';

@Component({
  selector: 'app-prestations-list',
  standalone: true,
  imports: [
    CommonModule, RouterLink,
    FormsModule,
    PrestationCardComponent,
    SkeletonGridComponent,
    EmptyStateComponent,
  ],
  template: `
    <section class="prestations-page">
      <!-- En-tête immersif cohérent avec Hébergements -->
      <div class="page-head">
        <div>
          <span class="eyebrow">Prestations touristiques</span>
          <h1>{{ sejour ? 'Activités disponibles pour votre séjour' : 'Vivez des expériences authentiques' }}</h1>
          <a *ngIf="sejour" routerLink="/voyageur/reservations">Retour à mes séjours</a>
          <p *ngIf="!loading && !errorMessage && !needsAuth">
            {{ filteredPrestations.length }} prestation{{ filteredPrestations.length > 1 ? 's' : '' }}
            trouvée{{ filteredPrestations.length > 1 ? 's' : '' }}
          </p>
        </div>

        <div class="filters-grid">
          <input
            aria-label="Rechercher une activité" type="text"
            [(ngModel)]="searchTerm"
            (ngModelChange)="applyFilters()"
            placeholder="Rechercher une activité, atelier…"
            class="search-input"
          />
          <input
            aria-label="Prix maximal en dinars" type="number"
            min="0"
            [(ngModel)]="maxPrix"
            (ngModelChange)="applyFilters()"
            placeholder="Prix max (TND)"
            class="num-input"
          />
          <select
            aria-label="Hébergement" [(ngModel)]="selectedHebergementId"
            (ngModelChange)="applyFilters()"
            class="select-input"
            *ngIf="maisons.length && !sejour"
          >
            <option [ngValue]="null">Tous les hébergements</option>
            <option *ngFor="let m of maisons" [ngValue]="m.id">
              {{ m.nom }} ({{ m.ville }})
            </option>
          </select>
          <select
            aria-label="Disponibilité" *ngIf="!sejour" [(ngModel)]="disponibilite" (ngModelChange)="applyFilters()">
            <option value="">Toutes les disponibilités</option>
            <option value="libre">Places disponibles</option>
            <option value="complet">Sans disponibilité</option>
            <option *ngIf="horairesManquants" value="inconnu">Disponibilité à vérifier</option>
          </select>
          <select aria-label="Trier les prestations" [(ngModel)]="sortBy"
            (ngModelChange)="applyFilters()"
            class="select-input"
          >
            <option value="date_asc">Date (plus proche)</option>
            <option value="prix_asc">Prix croissant</option>
            <option value="prix_desc">Prix décroissant</option>
            <option value="capacite_desc">Plus de places</option>
          </select>
          <button
            type="button"
            class="mb-btn-outline"
            *ngIf="hasActiveFilters"
            (click)="resetFilters()"
          >
            Réinitialiser
          </button>
        </div>
      </div>

      <!-- Barre de catégories MS3 (style stay-filter du template Airbnb) -->
      <div class="category-bar">
        <button
          type="button"
          class="cat-pill"
          [class.active]="!selectedCategorie"
          [attr.aria-pressed]="!selectedCategorie" (click)="selectCategorie(null)"
        >
          <span class="material-symbols-outlined">apps</span>
          <span>Toutes</span>
        </button>
        <button
          type="button"
          class="cat-pill"
          *ngFor="let cat of categories"
          [class.active]="selectedCategorie === cat.value"
          [attr.aria-pressed]="selectedCategorie === cat.value" (click)="selectCategorie(cat.value)"
        >
          <span class="material-symbols-outlined">{{ cat.icon }}</span>
          <span>{{ cat.label }}</span>
        </button>
      </div>

      <app-skeleton-grid *ngIf="loading" [count]="8"></app-skeleton-grid>

      <app-empty-state
        *ngIf="!loading && needsAuth"
        icon="lock"
        tone="warning"
        title="Découvrez nos activités"
        message="Connectez-vous pour consulter les horaires et retrouver vos séjours."
        actionLabel="Se connecter"
        (action)="auth.login()"
      ></app-empty-state>

      <app-empty-state
        *ngIf="!loading && !needsAuth && errorMessage"
        icon="cloud_off"
        tone="warning"
        title="Impossible de charger les prestations"
        [message]="errorMessage"
        actionLabel="Réessayer"
        (action)="loadData()"
      ></app-empty-state>

      <div class="avertissement" role="status" *ngIf="!loading && !errorMessage && !needsAuth && horairesManquants">
        <span>Certains horaires sont momentanément indisponibles. Vous pouvez consulter les activités et réessayer dans un instant.</span>
        <button type="button" class="mb-btn-outline" (click)="loadData()">Réessayer</button>
      </div>

      <app-empty-state
        *ngIf="!loading && !needsAuth && !errorMessage && filteredPrestations.length === 0"
        icon="explore_off"
        title="Aucune prestation ne correspond"
        [message]="hasActiveFilters ? 'Essayez avec d’autres filtres.' : 'Aucun créneau à proposer pour le moment.'"
        [actionLabel]="hasActiveFilters ? 'Réinitialiser les filtres' : ''"
        (action)="resetFilters()"
      ></app-empty-state>

      <div
        class="prestations-grid"
        *ngIf="!loading && !needsAuth && !errorMessage && filteredPrestations.length"
      >
        <app-prestation-card
          *ngFor="let p of filteredPrestations"
          [prestation]="p" [sejour]="sejour"
          [hebergementNom]="maisonNames[p.hebergementId] || null"
        ></app-prestation-card>
      </div>
    </section>
  `,
  styles: [
    `
      .prestations-page {
        max-width: 1440px;
        margin: 0 auto;
        padding: 32px 24px 56px;

        @media (max-width: 640px) {
          padding: 20px 16px 40px;
        }
      }
      .avertissement {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 12px;
        padding: 14px 18px;
        margin-bottom: 20px;
        border-radius: var(--mb-radius-sm);
        color: var(--mb-primary-dark);
        background: var(--mb-primary-light);
      }
      .page-head {
        display: flex;
        flex-direction: column;
        gap: 18px;
        margin-bottom: 20px;

        .eyebrow {
          font-size: 12px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.8px;
          color: var(--mb-accent);
        }
        h1 {
          font-family: var(--mb-font-display);
          font-size: clamp(26px, 3vw, 38px);
          color: var(--mb-primary-dark);
          margin-top: 4px;
        }
        p {
          font-size: 14px;
          color: var(--mb-text-muted);
          margin-top: 4px;
        }
      }
      .filters-grid {
        display: flex;
        flex-wrap: wrap;
        gap: 10px;
        align-items: center;

        input,
        select {
          padding: 10px 14px;
          border: 1.5px solid var(--mb-border);
          border-radius: var(--mb-radius-sm);
          font-size: 14px;
          font-family: inherit;
          background: #fff;
          color: var(--mb-text);

          &:focus {
            outline: none;
            border-color: var(--mb-primary);
          }
        }
        .search-input {
          min-width: 240px;
          flex: 1;
          max-width: 340px;
        }
        .num-input {
          width: 140px;
        }
        .select-input {
          min-width: 160px; max-width: 100%;
        }
      }
      .category-bar {
        display: flex;
        gap: 10px;
        overflow-x: auto;
        padding: 10px 0 22px;
        margin-bottom: 18px;
        border-bottom: 1px solid var(--mb-border);

        .cat-pill {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          padding: 10px 18px;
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
            font-size: 18px;
          }

          &:hover {
            border-color: var(--mb-primary);
            color: var(--mb-primary-dark);
            transform: translateY(-1px);
          }

          &.active {
            background: var(--mb-primary);
            border-color: var(--mb-primary);
            color: #fff;
            box-shadow: 0 4px 12px rgba(14, 107, 168, 0.25);
          }
        }
      }
      .prestations-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(min(275px, 100%), 1fr));
        gap: 30px 24px;
      }
    `,
  ],
})
export class PrestationsListComponent implements OnInit {
  private prestationService = inject(PrestationService);
  private hebergementService = inject(HebergementService);
  private route = inject(ActivatedRoute);
  readonly auth = inject(AuthService);

  categories = CATEGORIES_PRESTATION;
  prestations: PrestationDTO[] = [];
  filteredPrestations: PrestationDTO[] = [];
  maisons: MaisonResponse[] = [];
  maisonNames: Record<number, string> = {};

  selectedCategorie: CategoriePrestation | null = null;
  searchTerm = '';
  sejour = 0;
  disponibilite = '';
  maxPrix: number | null = null;
  selectedHebergementId: number | null = null;
  sortBy: 'date_asc' | 'prix_asc' | 'prix_desc' | 'capacite_desc' = 'date_asc';

  private chargement?: Subscription;
  horairesManquants = false;
  loading = true;
  errorMessage = '';
  needsAuth = false;

  get hasActiveFilters(): boolean {
    return Boolean(
      this.disponibilite || this.selectedCategorie ||
        this.searchTerm.trim() ||
        this.maxPrix !== null ||
        this.selectedHebergementId !== null
    );
  }

  ngOnInit(): void {
    this.route.queryParams.subscribe((params) => {
      this.selectedCategorie = params['categorie'] ?? null;
      this.sejour = Number(params['sejour']) || 0;
      this.selectedHebergementId = this.sejour ? null : Number(params['hebergementId']) || null;
      this.loadData();
    });
  }

  ngOnDestroy() {
    this.chargement?.unsubscribe();
  }

  loadData(): void {
    this.chargement?.unsubscribe();
    this.loading = true;
    this.errorMessage = '';
    this.filteredPrestations = [];
    this.needsAuth = false;

    const offres = this.sejour ? this.prestationService.disponibles(this.sejour) : this.prestationService.listerPrestations();
    this.chargement = forkJoin({ offres, maisons: this.hebergementService.listerMaisons() }).pipe(
      timeout(15000),
      tap(({ offres, maisons }) => {
        this.maisons = maisons;
        this.maisonNames = Object.fromEntries(maisons.map(m => [m.id, m.nom]));
        this.prestations = offres;
        this.horairesManquants = offres.some(p => !horairesConnus(p));
        if (!this.horairesManquants && this.disponibilite === 'inconnu') this.disponibilite = '';
        this.applyFilters();
      }),
      finalize(() => { this.loading = false; })
    ).subscribe({
      error: err => {
        if (err.status === 401) this.needsAuth = true;
        else this.errorMessage = messagePrestation(err);
      }
    });
  }

  selectCategorie(cat: CategoriePrestation | null): void {
    this.selectedCategorie = cat;
    this.applyFilters();
  }

  applyFilters(): void {
    let result = [...this.prestations];

    if (this.disponibilite) {
      result = result.filter(p => {
        if (!horairesConnus(p)) return this.disponibilite === 'inconnu';
        return this.disponibilite === (prochain(p) ? 'libre' : 'complet');
      });
    }
    if (this.selectedCategorie) {
      result = result.filter((p) => p.categorie === this.selectedCategorie);
    }
    if (this.searchTerm.trim()) {
      const q = this.searchTerm.trim().toLowerCase();
      result = result.filter(
        (p) =>
          p.titre?.toLowerCase().includes(q) ||
          p.description?.toLowerCase().includes(q) ||
          (this.maisonNames[p.hebergementId] || '').toLowerCase().includes(q)
      );
    }
    if (this.maxPrix !== null && this.maxPrix >= 0) {
      result = result.filter((p) => Number(p.prix) <= this.maxPrix!);
    }
    if (this.selectedHebergementId !== null) {
      result = result.filter(
        (p) => Number(p.hebergementId) === Number(this.selectedHebergementId)
      );
    }

    switch (this.sortBy) {
      case 'prix_asc':
        result.sort((a, b) => Number(a.prix) - Number(b.prix));
        break;
      case 'prix_desc':
        result.sort((a, b) => Number(b.prix) - Number(a.prix));
        break;
      case 'capacite_desc':
        result.sort((a, b) => (prochain(b)?.placesRestantes ?? 0) - (prochain(a)?.placesRestantes ?? 0));
        break;
      default:
        result.sort(
          (a, b) => dateCatalogue(a).localeCompare(dateCatalogue(b))
        );
    }

    this.filteredPrestations = result;
  }

  resetFilters(): void {
    this.selectedCategorie = null;
    this.searchTerm = '';
    this.maxPrix = null;
    this.selectedHebergementId = null;
    this.disponibilite = '';
    this.sortBy = 'date_asc';
    this.applyFilters();
  }
}
