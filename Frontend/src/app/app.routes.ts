import { Routes } from '@angular/router';
import { PublicLayoutComponent } from './layouts/public-layout/public-layout.component';
import { VoyageurLayoutComponent } from './layouts/voyageur-layout/voyageur-layout.component';
import { roleGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  // =========================================================
  // ESPACE PUBLIC (VISITEUR)
  // =========================================================
  {
    path: '',
    component: PublicLayoutComponent,
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./features/public/home/home.component').then((m) => m.HomeComponent),
      },
      {
        path: 'hebergements',
        loadComponent: () =>
          import('./features/public/hebergements/hebergements-list.component').then(
            (m) => m.HebergementsListComponent
          ),
      },
      {
        path: 'hebergements/:id',
        loadComponent: () =>
          import('./features/public/hebergements/hebergement-detail.component').then(
            (m) => m.HebergementDetailComponent
          ),
      },
      {
        path: 'prestations',
        loadComponent: () =>
          import('./features/public/prestations/prestations-list.component').then(
            (m) => m.PrestationsListComponent
          ),
      },
      {
        path: 'prestations/:id',
        loadComponent: () =>
          import('./features/public/prestations/prestation-detail.component').then(
            (m) => m.PrestationDetailComponent
          ),
      },
      {
        path: 'hote/prestations',
        canActivate: [roleGuard(['HOTE'])],
        loadComponent: () => import('./features/hote/prestations-hote.component').then(
          m => m.PrestationsHoteComponent
        ),
      },
      {
        path: 'a-propos',
        loadComponent: () =>
          import('./features/public/about/about.component').then((m) => m.AboutComponent),
      },
      {
        path: 'espace-bientot',
        loadComponent: () =>
          import('./features/public/coming-soon/coming-soon.component').then(
            (m) => m.ComingSoonComponent
          ),
      },
      {
        path: 'acces-refuse',
        loadComponent: () =>
          import('./features/public/access-denied/access-denied.component').then(
            (m) => m.AccessDeniedComponent
          ),
      },
    ],
  },

  // =========================================================
  // ESPACE VOYAGEUR (protégé par Keycloak + rôle VOYAGEUR)
  // =========================================================
  {
    path: 'voyageur',
    component: VoyageurLayoutComponent,
    canActivate: [roleGuard(['VOYAGEUR'])],
    children: [
      { path: '', redirectTo: 'profil', pathMatch: 'full' },
      {
        path: 'profil',
        loadComponent: () =>
          import('./features/voyageur/profil/profil.component').then(
            (m) => m.ProfilComponent
          ),
      },
      {
        path: 'reservations',
        loadComponent: () =>
          import('./features/voyageur/reservations/mes-reservations.component').then(
            (m) => m.MesReservationsComponent
          ),
      },
      {
        path: 'prestations',
        loadComponent: () =>
          import('./features/voyageur/prestations/mes-prestations.component').then(
            (m) => m.MesPrestationsComponent
          ),
      },
      {
        path: 'avis',
        loadComponent: () =>
          import('./features/voyageur/avis/mes-avis.component').then(
            (m) => m.MesAvisComponent
          ),
      },
      {
        path: 'preferences',
        loadComponent: () =>
          import('./features/voyageur/recommandations/mes-preferences.component').then(
            (m) => m.MesPreferencesComponent
          ),
      },
      {
        path: 'recommandations',
        loadComponent: () =>
          import('./features/voyageur/recommandations/mes-recommandations.component').then(
            (m) => m.MesRecommandationsComponent
          ),
      },
    ],
  },

  // =========================================================
  // - path: 'admin' → AdminLayoutComponent + roleGuard(['ADMIN'])
  // =========================================================

  { path: '**', redirectTo: '' },
];
