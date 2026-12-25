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

    // L'utilisateur est connecté mais n'a pas le rôle requis : afficher 403 Accès refusé
    notification.error('Accès refusé : cette interface est réservée à un autre rôle.');
    return router.createUrlTree(['/acces-refuse']);
  };
}
