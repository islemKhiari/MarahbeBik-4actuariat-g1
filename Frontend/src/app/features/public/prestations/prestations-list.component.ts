import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { finalize, Subscription, tap, timeout } from 'rxjs';
import { PrestationService } from '../../../core/services/prestation.service';
import { HebergementService } from '../../../core/services/hebergement.service';
import { AuthService } from '../../../core/auth/auth.service';
import {
  CATEGORIES_PRESTATION,
  CategoriePrestation,
  PrestationDTO,
} from '../../../shared/models/prestation.model';
import { dateCatalogue, filtrerHoraires, normaliser, horairesConnus, messagePrestation, prochain } from '../../../shared/utilities/prestations';
import { AssistantVoyageurPrestationsComponent } from '../../../shared/components/prestation-card/assistant-voyageur-prestations.component';
import { IconePrestationComponent } from '../../../shared/components/prestation-card/icone-prestation.component';
import { PrestationCardComponent } from '../../../shared/components/prestation-card/prestation-card.component';
import { SkeletonGridComponent } from '../../../shared/components/skeleton-grid/skeleton-grid.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';

@Component({
  selector: 'app-prestations-list',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    AssistantVoyageurPrestationsComponent, PrestationCardComponent, IconePrestationComponent,
    SkeletonGridComponent,
    EmptyStateComponent,
  ],
  templateUrl: './prestations-list.component.html',
  styleUrl: './prestations-list.component.scss',
})
export class PrestationsListComponent implements OnInit {
  private prestationService = inject(PrestationService);
  private hebergementService = inject(HebergementService);
  private route = inject(ActivatedRoute);
  readonly auth = inject(AuthService);

  categories = CATEGORIES_PRESTATION;
  prestations: PrestationDTO[] = [];
  readonly filteredPrestations = signal<PrestationDTO[]>([]);
  villesParMaison = new Map<number,string>();
  villes:string[]=[];
  ville='';

  selectedCategorie: CategoriePrestation | null = null;
  searchTerm = '';
  disponibilite = '';
  maxPrix: number | null = null;
  selectedHebergementId: number | null = null;
  sortBy: 'date_asc' | 'prix_asc' | 'prix_desc' | 'capacite_desc' = 'date_asc';

  date = '';
  places: number | null = null;
  private chargementMaisons?: Subscription;
  erreurMaisons = false;
  private chargement?: Subscription;
  horairesManquants = false;
  loading = true;
  errorMessage = '';
  needsAuth = false;

  get hasActiveFilters(): boolean {
    return Boolean(
      this.date || this.places !== null || this.disponibilite || this.selectedCategorie ||
        this.searchTerm.trim() ||
        this.maxPrix !== null ||
        this.selectedHebergementId !== null || !!this.ville
    );
  }

  ngOnInit(): void {
    this.chargerMaisons();
    this.route.queryParams.subscribe((params) => {
      this.ville = '';
      this.disponibilite = '';
      this.selectedCategorie = params['categorie'] ?? null;
      this.date = params['date'] || '';
      this.places = Number(params['places']) || null;
      this.selectedHebergementId = Number(params['hebergementId']) || null;
      this.loadData();
    });
  }

  chargerMaisons() {
    this.erreurMaisons = false;
    this.chargementMaisons?.unsubscribe();
    this.chargementMaisons = this.hebergementService.listerMaisons().pipe(
      timeout(12000),
      tap(maisons => {
        this.villesParMaison = new Map(maisons.map(m => [m.id,m.ville?.trim() || '']));
        this.villes = [...new Set(this.villesParMaison.values())].filter(Boolean).sort((a,b)=>a.localeCompare(b,'fr'));
        this.applyFilters();
      })
    ).subscribe({ error: () => { this.erreurMaisons = true; } });
  }

  ngOnDestroy() {
    this.chargementMaisons?.unsubscribe();
    this.chargement?.unsubscribe();
  }

  loadData(): void {
    this.chargement?.unsubscribe();
    this.loading = true;
    this.errorMessage = '';
    this.prestations = [];
    this.filteredPrestations.set([]);
    this.needsAuth = false;

    const offres = this.prestationService.listerPrestations();
    this.chargement = offres.pipe(
      timeout(15000),
      tap(offres => {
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
    if (this.places && this.disponibilite==='complet' ||
        (this.date || this.places) && this.disponibilite==='inconnu') this.disponibilite='';
    let result = this.prestations.map(p => filtrerHoraires(p, this.date, this.places))
      .filter((p): p is PrestationDTO => p !== null);
    if (this.groupeInvalide || this.prixInvalide) result = [];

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
      const q = normaliser(this.searchTerm);
      result = result.filter(p => normaliser([p.titre, p.description, this.villesParMaison.get(p.hebergementId),
        this.categories.find(cat => cat.value === p.categorie)?.label].join(' ')).includes(q));
    }
    if (this.maxPrix !== null && this.maxPrix >= 0) {
      result = result.filter((p) => Number(p.prix) <= this.maxPrix!);
    }
    if (this.ville) result=result.filter(p=>this.villesParMaison.get(p.hebergementId)===this.ville);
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

    this.filteredPrestations.set(result);
  }

  get prixInvalide() {
    return this.maxPrix!==null && (!Number.isFinite(this.maxPrix) || this.maxPrix<0);
  }

  get groupeInvalide() {
    return this.places !== null && (!Number.isInteger(this.places) || this.places < 1);
  }

  resetFilters(): void {
    this.date = '';
    this.places = null;
    this.selectedCategorie = null;
    this.searchTerm = '';
    this.maxPrix = null;
    this.selectedHebergementId = null;
    this.ville='';
    this.disponibilite = '';
    this.sortBy = 'date_asc';
    this.applyFilters();
  }
}
