import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';

@Component({
  selector: 'app-profil',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="page-wrap mb-fade-up">
      <header class="head">
        <span class="eyebrow">Espace Voyageur</span>
        <h1>Mon profil</h1>
        <p>Vos informations et vos séjours.</p>
      </header>

      <div class="profile-card mb-card" *ngIf="auth.profile() as p">
        <div class="avatar-lg">{{ (p.firstName || p.username)[0] | uppercase }}</div>
        <div class="fields">
          <div class="field">
            <label>Nom complet</label>
            <strong>{{ p.fullName }}</strong>
          </div>
          <div class="field">
            <label>Adresse e-mail</label>
            <strong>{{ p.email || 'Non renseignée' }}</strong>
          </div>
          <div class="field">
            <label>Rôles attribués</label>
            <div class="roles">
              <span class="role-badge" *ngFor="let r of p.roles">{{ r === 'HOTE' ? 'Hôte' : r === 'ADMIN' ? 'Administrateur' : 'Voyageur' }}</span>
            </div>
          </div>
        </div>
      </div>

      <div class="shortcuts">
        <a routerLink="/voyageur/reservations" class="shortcut mb-card">
          <span class="material-symbols-outlined">hotel</span>
          <h3>Mes réservations</h3>
          <p>Suivre vos séjours, statuts et annulations</p>
        </a>
        <a routerLink="/voyageur/prestations" class="shortcut mb-card">
          <span class="material-symbols-outlined">explore</span>
          <h3>Mes prestations</h3>
          <p>Gérer vos activités et expériences réservées</p>
        </a>
        <a routerLink="/voyageur/avis" class="shortcut mb-card">
          <span class="material-symbols-outlined">rate_review</span>
          <h3>Mes avis</h3>
          <p>Noter vos séjours terminés et modifier vos avis</p>
        </a>
        <a routerLink="/voyageur/recommandations" class="shortcut mb-card">
          <span class="material-symbols-outlined">auto_awesome</span>
          <h3>Recommandations</h3>
          <p>Découvrir des maisons selon vos préférences</p>
        </a>
      </div>
    </div>
  `,
  styles: [
    `
      .page-wrap { display: flex; flex-direction: column; gap: 24px; }
      .eyebrow {
        font-size: 12px;
        font-weight: 700;
        text-transform: uppercase;
        color: var(--mb-accent);
        letter-spacing: 0.7px;
      }
      h1 {
        font-family: var(--mb-font-display);
        font-size: 30px;
        color: var(--mb-primary-dark);
        margin-top: 4px;
      }
      .head p { color: var(--mb-text-muted); font-size: 14.5px; margin-top: 4px; }
      .profile-card {
        padding: 28px;
        display: flex;
        align-items: center;
        gap: 28px;
        flex-wrap: wrap;
      }
      .avatar-lg {
        width: 82px;
        height: 82px;
        border-radius: 50%;
        background: linear-gradient(135deg, var(--mb-primary) 0%, var(--mb-accent) 100%);
        color: #fff;
        font-size: 32px;
        font-weight: 700;
        display: grid;
        place-items: center;
        flex-shrink: 0;
      }
      .fields {
        flex: 1;
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
        gap: 18px;
      }
      .field {
        display: flex;
        flex-direction: column;
        gap: 4px;
        label { font-size: 12px; color: var(--mb-text-muted); font-weight: 600; }
        strong { font-size: 15.5px; color: var(--mb-text); }
      }
      .roles { display: flex; gap: 8px; flex-wrap: wrap; }
      .role-badge {
        background: var(--mb-primary-light);
        color: var(--mb-primary-dark);
        font-size: 12px;
        font-weight: 700;
        padding: 4px 10px;
        border-radius: 999px;
      }
      .shortcuts {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
        gap: 16px;
      }
      .shortcut {
        padding: 22px;
        text-decoration: none;
        display: flex;
        flex-direction: column;
        gap: 8px;
        transition: transform 0.18s ease, border-color 0.2s ease;
        &:hover {
          transform: translateY(-2px);
          border-color: var(--mb-primary);
        }
        .material-symbols-outlined { font-size: 30px; color: var(--mb-primary); }
        h3 { font-size: 16px; color: var(--mb-text); }
        p { font-size: 13px; color: var(--mb-text-muted); line-height: 1.45; }
      }
    `,
  ],
})
export class ProfilComponent {
  readonly auth = inject(AuthService);
}
