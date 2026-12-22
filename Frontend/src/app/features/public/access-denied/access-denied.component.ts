import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';

@Component({
  selector: 'app-access-denied',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <section class="status-page">
      <div class="card mb-card">
        <span class="material-symbols-outlined icon">lock</span>
        <h1>Accès refusé (403)</h1>
        <p>
          Vous ne disposez pas des autorisations nécessaires pour accéder à cette ressource.
        </p>
        <div class="actions">
          <a routerLink="/" class="mb-btn-primary">Retour à l’accueil</a>
          <button
            *ngIf="!auth.isAuthenticated()"
            type="button"
            class="mb-btn-outline"
            (click)="auth.login()"
          >
            Se connecter
          </button>
        </div>
      </div>
    </section>
  `,
  styles: [
    `
      .status-page {
        min-height: 70vh;
        display: grid;
        place-items: center;
        padding: 40px 20px;
      }
      .card {
        max-width: 520px;
        padding: 44px 36px;
        text-align: center;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 14px;
      }
      .icon {
        font-size: 52px;
        color: var(--mb-danger);
      }
      h1 {
        font-family: var(--mb-font-display);
        color: var(--mb-primary-dark);
        font-size: 28px;
      }
      p {
        color: var(--mb-text-muted);
        line-height: 1.6;
      }
      .actions {
        margin-top: 10px;
        display: flex;
        gap: 12px;
      }
    `,
  ],
})
export class AccessDeniedComponent {
  readonly auth = inject(AuthService);
}
