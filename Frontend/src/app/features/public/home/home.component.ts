import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { faSearch, faArrowRight } from '@fortawesome/free-solid-svg-icons';
import { HebergementService } from '../../../core/services/hebergement.service';
import { PrestationService } from '../../../core/services/prestation.service';
import { AuthService } from '../../../core/auth/auth.service';
import { MaisonResponse } from '../../../shared/models/hebergement.model';
import {
  CATEGORIES_PRESTATION,
  PrestationDTO,
} from '../../../shared/models/prestation.model';
import {
  TUNISIAN_DESTINATIONS,
  extractErrorMessage,
} from '../../../shared/utilities/format.utils';
import { StayCardComponent } from '../../../shared/components/stay-card/stay-card.component';
import { PrestationCardComponent } from '../../../shared/components/prestation-card/prestation-card.component';
import { SkeletonGridComponent } from '../../../shared/components/skeleton-grid/skeleton-grid.component';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    FontAwesomeModule,
    StayCardComponent,
    PrestationCardComponent,
    SkeletonGridComponent,
  ],
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.scss'],
})
export class HomeComponent implements OnInit {
  private hebergementService = inject(HebergementService);
  private prestationService = inject(PrestationService);
  private router = inject(Router);
  readonly auth = inject(AuthService);

  destinations = TUNISIAN_DESTINATIONS;
  categories = CATEGORIES_PRESTATION;

  ville = '';
  capacite: number | null = null;
  budgetMax: number | null = null;

  maisons: MaisonResponse[] = [];
  prestations: PrestationDTO[] = [];
  loadingMaisons = true;
  loadingPrestations = true;
  maisonsError = '';
  maisonsNeedsAuth = false;
  prestationsNeedsAuth = false;

  faSearch = faSearch;
  faArrowRight = faArrowRight;

  ngOnInit(): void {
    this.loadFeatured();
  }

  loadFeatured(): void {
    this.loadingMaisons = true;
    this.maisonsError = '';
    this.maisonsNeedsAuth = false;

    this.hebergementService.listerMaisons().subscribe({
      next: (data) => {
        this.maisons = data.slice(0, 8);
        this.loadingMaisons = false;
      },
      error: (err) => {
        this.loadingMaisons = false;
        if (err.status === 401) {
          this.maisonsNeedsAuth = true;
        } else {
          this.maisonsError = extractErrorMessage(err);
        }
      },
    });

    this.chargerPrestations();
  }

  erreurPrestations = false;
  chargerPrestations() {
    this.erreurPrestations = false;
    this.loadingPrestations = true;
    this.prestationsNeedsAuth = false;

    this.prestationService.listerPrestations().subscribe({
      next: (data) => {
        this.prestations = data.slice(0, 4);
        this.loadingPrestations = false;
      },
      error: (err) => {
        this.loadingPrestations = false;
        if (err.status === 401) {
          this.prestationsNeedsAuth = true;
        } else {
          this.erreurPrestations = true;
        }
      },
    });
  }

  onSearch(): void {
    const queryParams: Record<string, any> = {};
    if (this.ville.trim()) queryParams['ville'] = this.ville.trim();
    if (this.capacite && this.capacite > 0) queryParams['capacite'] = this.capacite;
    if (this.budgetMax && this.budgetMax > 0) queryParams['budgetMax'] = this.budgetMax;
    this.router.navigate(['/hebergements'], { queryParams });
  }

  goToDestination(city: string): void {
    this.router.navigate(['/hebergements'], { queryParams: { ville: city } });
  }

  goToCategory(categorie: string): void {
    this.router.navigate(['/prestations'], { queryParams: { categorie } });
  }
}
