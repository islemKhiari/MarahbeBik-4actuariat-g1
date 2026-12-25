import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, from, switchMap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from '../auth/auth.service';
import { NotificationService } from '../services/notification.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const notification = inject(NotificationService);

  const isGatewayCall = req.url.startsWith(environment.apiUrl);
  if (!isGatewayCall) {
    return next(req);
  }

  return from(auth.getValidToken()).pipe(
    switchMap((token) => {
      const authReq = token
        ? req.clone({
            setHeaders: {
              Authorization: `Bearer ${token}`,
            },
          })
        : req;

      return next(authReq).pipe(
        catchError((error: HttpErrorResponse) => {
          if (error.status === 401) {
            if (!auth.isAuthenticated()) {
              // Appel public bloqué par la Gateway (tant que permitAll n'est pas activé)
              // On laisse le composant afficher un état UX clair sans boucle infinie de redirection.
              return throwError(() => error);
            }
            notification.warning('Votre session a expiré. Veuillez vous reconnecter.');
            auth.login(router.url);
          } else if (error.status === 403) {
            notification.error(
              'Accès refusé : votre compte ne dispose pas des droits pour cette action.'
            );
          } else if (error.status === 400) {
            const msg = typeof error.error?.message === 'string' && error.error.message.trim()
              ? error.error.message
              : 'Requête invalide. Vérifiez les informations saisies.';
            notification.error(msg);
          } else if (error.status === 503 || error.error?.fallback) {
            notification.warning(
              'Service momentanément indisponible. Réessayez dans un instant.'
            );
          } else if (error.status >= 500) {
            notification.error(
              'Erreur interne du serveur. Veuillez réessayer plus tard.'
            );
          }
          return throwError(() => error);
        })
      );
    })
  );
};
