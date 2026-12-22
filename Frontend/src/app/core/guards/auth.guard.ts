import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AppRole, AuthService } from '../auth/auth.service';
import { NotificationService } from '../services/notification.service';

export const authGuard: CanActivateFn = async (_route, state) => {
  const auth = inject(AuthService);
  const notification = inject(NotificationService);

  if (auth.isAuthenticated()) {
    return true;
  }

  if (!auth.isKeycloakReachable()) {
    notification.warning(
      'Connexion momentanément indisponible. Réessayez dans un instant.'
    );
    return inject(Router).createUrlTree(['/']);
  }

  await auth.login(state.url);
  return false;
};

export function roleGuard(allowedRoles: AppRole[]): CanActivateFn {
  return async (_route, state) => {
    const auth = inject(AuthService);
    const router = inject(Router);
    const notification = inject(NotificationService);

    if (!auth.isAuthenticated()) {
      if (!auth.isKeycloakReachable()) {
        notification.warning(
          'Le service de connexion est momentanément indisponible.'
        );
        return router.createUrlTree(['/']);
      }
      await auth.login(state.url);
      return false;
    }

    if (auth.hasAnyRole(allowedRoles)) {
      return true;
    }

    // Rediriger les comptes sans accès vers leur propre espace.
    if (auth.isHote()) return router.createUrlTree(['/hote/prestations']);
    if (auth.isHoteOrAdminOnly()) {
      return router.createUrlTree(['/espace-bientot']);
    }

    notification.error('Cette page est réservée à un autre type de compte.');
    return router.createUrlTree(['/acces-refuse']);
  };
}
