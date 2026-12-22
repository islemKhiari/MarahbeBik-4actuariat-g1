import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { HeaderComponent } from '../../shared/components/header/header.component';
import { FooterComponent } from '../../shared/components/footer/footer.component';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-voyageur-layout',
  standalone: true,
  imports: [
    CommonModule,
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    HeaderComponent,
    FooterComponent,
  ],
  template: `
    <div class="voyageur-shell" data-theme="voyageur">
      <app-header [showSearch]="false"></app-header>

      <div class="voyageur-container">
        <aside class="voyageur-sidebar">
          <div class="profile-summary">
            <div class="avatar">{{ initials }}</div>
            <div>
              <h3>{{ auth.profile()?.fullName }}</h3>
              <span>Espace Voyageur</span>
            </div>
          </div>

          <nav class="side-nav" aria-label="Menu espace voyageur">
            <a routerLink="/voyageur/profil" routerLinkActive="active">
              <span class="material-symbols-outlined">person</span>
              Mon profil
            </a>
            <a routerLink="/voyageur/reservations" routerLinkActive="active">
              <span class="material-symbols-outlined">hotel</span>
              Mes réservations
            </a>
            <a routerLink="/voyageur/prestations" routerLinkActive="active">
              <span class="material-symbols-outlined">explore</span>
              Mes prestations
            </a>
            <a routerLink="/voyageur/avis" routerLinkActive="active">
              <span class="material-symbols-outlined">rate_review</span>
              Mes avis
            </a>
            <a routerLink="/voyageur/preferences" routerLinkActive="active">
              <span class="material-symbols-outlined">tune</span>
              Mes préférences
            </a>
            <a routerLink="/voyageur/recommandations" routerLinkActive="active">
              <span class="material-symbols-outlined">auto_awesome</span>
              Mes recommandations
            </a>
            <button type="button" class="logout-btn" (click)="auth.logout()">
              <span class="material-symbols-outlined">logout</span>
              Déconnexion
            </button>
          </nav>
        </aside>

        <section class="voyageur-main">
          <router-outlet></router-outlet>
        </section>
      </div>

      <app-footer></app-footer>
    </div>
  `,
  styles: [
    `
      .voyageur-shell {
        min-height: 100vh;
        display: flex;
        flex-direction: column;
        background: #fafbfc;
      }
      .voyageur-container {
        flex: 1;
        max-width: 1400px;
        width: 100%;
        margin: 0 auto;
        padding: 32px 24px;
        display: grid;
        grid-template-columns: 270px 1fr;
        gap: 28px;

        @media (max-width: 960px) {
          grid-template-columns: 1fr;
          padding: 20px 16px;
        }
      }
      .voyageur-sidebar {
        background: #fff;
        border: 1px solid var(--mb-border);
        border-radius: var(--mb-radius-lg);
        padding: 22px;
        height: fit-content;
        position: sticky;
        top: 86px;
        box-shadow: var(--mb-shadow-sm);

        @media (max-width: 960px) {
          position: static;
        }
      }
      .profile-summary {
        display: flex;
        align-items: center;
        gap: 12px;
        padding-bottom: 18px;
        margin-bottom: 16px;
        border-bottom: 1px solid var(--mb-border);

        .avatar {
          width: 46px;
          height: 46px;
          border-radius: 50%;
          background: linear-gradient(135deg, var(--mb-primary) 0%, var(--mb-accent) 100%);
          color: #fff;
          font-weight: 700;
          font-size: 16px;
          display: grid;
          place-items: center;
          flex-shrink: 0;
        }
        h3 {
          font-size: 15.5px;
          font-weight: 700;
          color: var(--mb-text);
          margin: 0;
        }
        span {
          font-size: 12.5px;
          color: var(--mb-text-muted);
        }
      }
      .side-nav {
        display: flex;
        flex-direction: column;
        gap: 6px;

        @media (max-width: 960px) {
          flex-direction: row;
          flex-wrap: wrap;
        }

        a,
        .logout-btn {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 11px 14px;
          border-radius: 10px;
          text-decoration: none;
          font-size: 14px;
          font-weight: 500;
          color: var(--mb-text-muted);
          background: transparent;
          border: none;
          cursor: pointer;
          font-family: inherit;
          transition: background-color 0.15s ease, color 0.15s ease;

          .material-symbols-outlined {
            font-size: 20px;
          }

          &:hover {
            background: var(--mb-surface-hover);
            color: var(--mb-primary-dark);
          }

          &.active {
            background: var(--mb-primary-light);
            color: var(--mb-primary-dark);
            font-weight: 700;
          }
        }

        .logout-btn {
          margin-top: 10px;
          color: var(--mb-danger);

          @media (max-width: 960px) {
            margin-top: 0;
          }

          &:hover {
            background: var(--mb-danger-bg);
            color: var(--mb-danger);
          }
        }
      }
      .voyageur-main {
        min-width: 0;
      }
    `,
  ],
})
export class VoyageurLayoutComponent {
  readonly auth = inject(AuthService);

  get initials(): string {
    const p = this.auth.profile();
    if (!p) return 'V';
    if (p.firstName || p.lastName) {
      return `${p.firstName?.[0] || ''}${p.lastName?.[0] || ''}`.toUpperCase();
    }
    return (p.username?.[0] || 'V').toUpperCase();
  }
}
