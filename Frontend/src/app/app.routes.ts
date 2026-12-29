import { CanActivateFn, Router, Routes } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from './core/auth/auth.service';
import { PublicLayoutComponent } from './layouts/public-layout/public-layout.component';
import { VoyageurLayoutComponent } from './layouts/voyageur-layout/voyageur-layout.component';
import { roleGuard } from './core/guards/auth.guard';

const redirectAfterLogin: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (auth.isAuthenticated() && auth.consumePostLoginRedirect()) {
    const target = auth.getPreferredHomeRoute();
    if (target !== '/') return router.parseUrl(target);
  }
  return true;
};

export const routes: Routes = [
  // =========================================================
  // ESPACE PUBLIC (VISITEUR)
  // =========================================================
  {
    path: '',
    component: PublicLayoutComponent,
    canActivate: [redirectAfterLogin],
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
  // ESPACE ADMIN (CoreUI lazy-loadé — rôle ADMIN)
  // =========================================================
  {
    path: 'admin',
    canActivate: [roleGuard(['ADMIN'])],
    data: { scope: 'admin' },
    loadComponent: () =>
      import('./layouts/backoffice-layout/backoffice-layout.component').then(
        (m) => m.BackofficeLayoutComponent
      ),
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      {
        path: 'dashboard',
        data: { title: 'Tableau de bord' },
        loadComponent: () =>
          import('./features/backoffice/admin/dashboard/admin-dashboard.component').then(
            (m) => m.AdminDashboardComponent
          ),
      },
      {
        path: 'hebergements',
        data: { title: 'Hébergements' },
        loadComponent: () =>
          import('./features/backoffice/admin/hebergements/admin-hebergements.component').then(
            (m) => m.AdminHebergementsComponent
          ),
      },
      {
        path: 'prestations',
        data: { title: 'Prestations' },
        loadComponent: () =>
          import('./features/backoffice/admin/prestations/admin-prestations.component').then(
            (m) => m.AdminPrestationsComponent
          ),
      },
      {
        path: 'reservations',
        data: { title: 'Réservations' },
        loadComponent: () =>
          import('./features/backoffice/admin/reservations/admin-reservations.component').then(
            (m) => m.AdminReservationsComponent
          ),
      },
      {
        path: 'recommandations',
        data: { title: 'Recommandations' },
        loadComponent: () =>
          import('./features/backoffice/admin/recommandations/admin-recommandations.component').then(
            (m) => m.AdminRecommandationsComponent
          ),
      },
      {
        path: 'avis',
        data: { title: 'Avis & Modération' },
        loadComponent: () =>
          import('./features/backoffice/admin/avis/admin-avis.component').then(
            (m) => m.AdminAvisComponent
          ),
      },
    ],
  },

  // =========================================================
  // ESPACE PROPRIÉTAIRE (CoreUI lazy-loadé — rôle HOTE)
  // =========================================================
  {
    path: 'proprietaire',
    canActivate: [roleGuard(['HOTE'])],
    data: { scope: 'proprietaire' },
    loadComponent: () =>
      import('./layouts/backoffice-layout/backoffice-layout.component').then(
        (m) => m.BackofficeLayoutComponent
      ),
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      {
        path: 'dashboard',
        data: { title: 'Tableau de bord' },
        loadComponent: () =>
          import('./features/backoffice/proprietaire/dashboard/proprietaire-dashboard.component').then(
            (m) => m.ProprietaireDashboardComponent
          ),
      },
      {
        path: 'hebergements',
        data: { title: 'Mes hébergements' },
        loadComponent: () =>
          import('./features/backoffice/proprietaire/hebergements/proprietaire-hebergements.component').then(
            (m) => m.ProprietaireHebergementsComponent
          ),
      },
      {
        path: 'prestations',
        data: { title: 'Mes prestations' },
        loadComponent: () =>
          import('./features/backoffice/proprietaire/prestations/proprietaire-prestations.component').then(
            (m) => m.ProprietairePrestationsComponent
          ),
      },
      {
        path: 'reservations',
        data: { title: 'Réservations reçues' },
        loadComponent: () =>
          import('./features/backoffice/proprietaire/reservations/proprietaire-reservations.component').then(
            (m) => m.ProprietaireReservationsComponent
          ),
      },
      {
        path: 'calendrier',
        data: { title: 'Calendrier' },
        loadComponent: () =>
          import('./features/backoffice/proprietaire/calendrier/proprietaire-calendrier.component').then(
            (m) => m.ProprietaireCalendrierComponent
          ),
      },
      {
        path: 'avis',
        data: { title: 'Avis sur mes biens' },
        loadComponent: () =>
          import('./features/backoffice/proprietaire/avis/proprietaire-avis.component').then(
            (m) => m.ProprietaireAvisComponent
          ),
      },
    ],
  },

  { path: '**', redirectTo: '' },
];
