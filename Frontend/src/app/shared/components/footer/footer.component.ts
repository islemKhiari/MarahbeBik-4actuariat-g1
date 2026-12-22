import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <footer class="mb-footer">
      <div class="mb-footer__inner">
        <div class="mb-footer__brand">
          <div class="logo-row">
            <img src="assets/icons/marhabebik-logo.svg" alt="MarahbeBik" />
            <span>Marahbe<strong>Bik</strong></span>
          </div>
          <p>
            Plateforme tunisienne de maisons d’hôtes authentiques, prestations locales
            et recommandations personnalisées.
          </p>
        </div>

        <div class="mb-footer__col">
          <h4>Découvrir</h4>
          <a routerLink="/hebergements">Hébergements</a>
          <a routerLink="/prestations">Prestations touristiques</a>
          <a routerLink="/hebergements" [queryParams]="{ ville: 'Sidi Bou Saïd' }">Sidi Bou Saïd</a>
          <a routerLink="/hebergements" [queryParams]="{ ville: 'Djerba' }">Djerba</a>
        </div>

        <div class="mb-footer__col">
          <h4>Destinations</h4>
          <a routerLink="/hebergements" [queryParams]="{ ville: 'Hammamet' }">Hammamet</a>
          <a routerLink="/hebergements" [queryParams]="{ ville: 'Sousse' }">Sousse</a>
          <a routerLink="/hebergements" [queryParams]="{ ville: 'Tozeur' }">Tozeur</a>
          <a routerLink="/hebergements" [queryParams]="{ ville: 'Tunis' }">Tunis</a>
        </div>

        <div class="mb-footer__col">
          <h4>MarahbeBik</h4>
          <a routerLink="/a-propos">À propos</a>
          <a routerLink="/voyageur/reservations">Mes réservations</a>
          <a routerLink="/voyageur/prestations">Mes prestations</a>
          <a routerLink="/voyageur/recommandations">Recommandations</a>
        </div>
      </div>

      <div class="mb-footer__bottom">
        <span>© 2026 MarahbeBik — Un séjour, des rencontres, des expériences.</span>
        <span>Projet Académique ESPRIT · 4e Actuariat · Architecture Web Distribuée</span>
      </div>
    </footer>
  `,
  styles: [
    `
      .mb-footer {
        background: #f8f5f1;
        border-top: 1px solid var(--mb-border);
        margin-top: 64px;
        color: var(--mb-text);
      }
      .mb-footer__inner {
        max-width: 1440px;
        margin: 0 auto;
        padding: 48px 24px 32px;
        display: grid;
        grid-template-columns: 1.6fr 1fr 1fr 1fr;
        gap: 32px;

        @media (max-width: 900px) {
          grid-template-columns: 1fr 1fr;
        }
        @media (max-width: 560px) {
          grid-template-columns: 1fr;
        }
      }
      .logo-row {
        display: flex;
        align-items: center;
        gap: 10px;
        font-family: var(--mb-font-display);
        font-size: 22px;
        font-weight: 700;
        color: var(--mb-primary-dark);
        img {
          width: 34px;
          height: 34px;
        }
        strong {
          color: var(--mb-accent);
        }
      }
      .mb-footer__brand p {
        margin-top: 12px;
        font-size: 14px;
        line-height: 1.6;
        color: var(--mb-text-muted);
        max-width: 320px;
      }
      .mb-footer__col {
        display: flex;
        flex-direction: column;
        gap: 10px;
        h4 {
          font-size: 14px;
          font-weight: 700;
          color: var(--mb-primary-dark);
          margin-bottom: 4px;
        }
        a {
          text-decoration: none;
          font-size: 14px;
          color: var(--mb-text-muted);
          transition: color 0.15s ease;
          &:hover {
            color: var(--mb-primary);
          }
        }
      }
      .mb-footer__bottom {
        max-width: 1440px;
        margin: 0 auto;
        padding: 18px 24px 28px;
        border-top: 1px solid var(--mb-border);
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        gap: 12px;
        font-size: 13px;
        color: var(--mb-text-muted);
      }
    `,
  ],
})
export class FooterComponent {}
