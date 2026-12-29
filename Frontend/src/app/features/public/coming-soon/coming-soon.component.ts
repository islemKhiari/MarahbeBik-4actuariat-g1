import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';

@Component({
  selector: 'app-coming-soon',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <section class="status-page">
      <div class="card mb-card">
        <span class="material-symbols-outlined icon">construction</span>
        <h1>Espace dédié en préparation</h1>
        <p>
          Bonjour {{ auth.profile()?.fullName }}. Certaines rubriques de votre compte sont encore en préparation.
        </p>
        <div class="actions">
          <a *ngIf="auth.isHote()" routerLink="/proprietaire/prestations" class="mb-btn-primary">Gérer mes prestations</a>
          <a routerLink="/" class="mb-btn-outline">Retour à l’accueil</a>
          <button type="button" class="mb-btn-primary" (click)="auth.logout()">
            Se déconnecter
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
        max-width: 560px;
        padding: 44px 36px;
        text-align: center;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 14px;
      }
      .icon {
        font-size: 52px;
        color: var(--mb-accent);
      }
      h1 {
        font-family: var(--mb-font-display);
        color: var(--mb-primary-dark);
        font-size: 28px;
      }
      p {
        font-size: 15px;
        line-height: 1.6;
        color: var(--mb-text);
      }
      .sub {
        color: var(--mb-text-muted);
        font-size: 14px;
      }
      .actions {
        margin-top: 12px;
        display: flex;
        flex-wrap: wrap;
        gap: 12px;
        justify-content: center;
      }
    `,
  ],
})
export class ComingSoonComponent {
  readonly auth = inject(AuthService);
}
