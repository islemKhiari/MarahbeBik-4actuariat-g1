import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { RecommandationService } from '../../../core/services/recommandation.service';
import { AuthService } from '../../../core/auth/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { PreferenceResponse } from '../../../shared/models/recommandation.model';
import {
  TUNISIAN_DESTINATIONS,
  extractErrorMessage,
  formatCurrencyTND,
} from '../../../shared/utilities/format.utils';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';

@Component({
  selector: 'app-mes-preferences',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, EmptyStateComponent],
  template: `
    <div class="page-wrap mb-fade-up">
      <header class="head">
        <div>
          <span class="eyebrow">Préférences de voyage</span>
          <h1>Mes préférences</h1>
          <p>Renseignez vos critères pour alimenter vos recommandations personnalisées.</p>
        </div>
        <a routerLink="/voyageur/recommandations" class="mb-btn-outline">
          Voir mes recommandations
        </a>
      </header>

      <!-- Formulaire création / modification -->
      <form class="form-card mb-card" (ngSubmit)="submit()">
        <h2>{{ editingId ? 'Modifier la préférence' : 'Ajouter une préférence' }}</h2>

        <div class="grid-2">
          <div class="field">
            <label for="pref-dest">Destination souhaitée</label>
            <input
              id="pref-dest"
              type="text"
              [(ngModel)]="destination"
              name="destination"
              list="tn-cities"
              placeholder="Ex : Djerba, Hammamet, Sidi Bou Saïd…"
              required
            />
            <datalist id="tn-cities">
              <option *ngFor="let d of destinations" [value]="d.name"></option>
            </datalist>
          </div>

          <div class="field">
            <label for="pref-type">Type d’hébergement</label>
            <select id="pref-type" [(ngModel)]="typeHebergement" name="typeHebergement" required>
              <option value="MAISON_HOTE">Maison d’hôtes</option>
              <option value="SIMPLE">Chambre simple</option>
              <option value="DOUBLE">Chambre double</option>
              <option value="SUITE">Suite</option>
              <option value="FAMILIALE">Familiale</option>
              <option value="VILLA">Villa / Dar</option>
            </select>
          </div>

          <div class="field">
            <label for="pref-min">Budget minimum (DT / nuit)</label>
            <input id="pref-min" type="number" min="0" [(ngModel)]="budgetMin" name="budgetMin" required />
          </div>

          <div class="field">
            <label for="pref-max">Budget maximum (DT / nuit)</label>
            <input id="pref-max" type="number" min="0" [(ngModel)]="budgetMax" name="budgetMax" required />
          </div>
        </div>

        <div class="form-actions">
          <button *ngIf="editingId" type="button" class="mb-btn-outline" (click)="resetForm()">
            Annuler
          </button>
          <button type="submit" class="mb-btn-primary" [disabled]="submitting">
            {{
              submitting
                ? 'Enregistrement…'
                : editingId
                ? 'Mettre à jour'
                : 'Enregistrer la préférence'
            }}
          </button>
        </div>
      </form>

      <div *ngIf="loading" class="mb-skeleton" style="height: 180px"></div>

      <app-empty-state
        *ngIf="!loading && errorMessage"
        icon="cloud_off"
        tone="warning"
        title="Préférences momentanément indisponibles"
        [message]="errorMessage"
        actionLabel="Réessayer"
        (action)="load()"
      ></app-empty-state>

      <app-empty-state
        *ngIf="!loading && !errorMessage && !preferences.length"
        icon="tune"
        title="Aucune préférence enregistrée"
        message="Créez votre première préférence ci-dessus pour indiquer votre budget et votre destination idéale."
      ></app-empty-state>

      <div class="prefs-grid" *ngIf="!loading && !errorMessage && preferences.length">
        <article class="pref-card mb-card" *ngFor="let p of preferences">
          <div class="pref-top">
            <span class="dest-chip">{{ p.destination }}</span>
            <span class="type-chip">{{ p.typeHebergement === 'MAISON_HOTE' ? 'Maison d’hôtes' : (p.typeHebergement | titlecase) }}</span>
          </div>
          <div class="budget">
            <strong>{{ formatPrice(p.budgetMin) }} – {{ formatPrice(p.budgetMax) }}</strong>
            <span>/ nuit</span>
          </div>
          <p class="reco-count">
            {{ (p.recommandationIds || []).length }} recommandation(s) associée(s)
          </p>
          <div class="card-actions">
            <button type="button" class="mb-btn-outline" (click)="startEdit(p)">Modifier</button>
            <button type="button" class="mb-btn-danger" (click)="remove(p)">Supprimer</button>
          </div>
        </article>
      </div>
    </div>
  `,
  styles: [
    `
      .page-wrap { display: flex; flex-direction: column; gap: 24px; }
      .head {
        display: flex;
        justify-content: space-between;
        align-items: flex-end;
        flex-wrap: wrap;
        gap: 14px;
        .eyebrow {
          font-size: 12px;
          font-weight: 700;
          text-transform: uppercase;
          color: var(--mb-accent);
        }
        h1 {
          font-family: var(--mb-font-display);
          font-size: 30px;
          color: var(--mb-primary-dark);
          margin-top: 4px;
        }
        p { font-size: 14.5px; color: var(--mb-text-muted); margin-top: 4px; }
      }
      .form-card {
        padding: 24px;
        display: flex;
        flex-direction: column;
        gap: 18px;
        h2 {
          font-family: var(--mb-font-display);
          font-size: 20px;
          color: var(--mb-primary-dark);
        }
      }
      .grid-2 {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
        gap: 16px;
      }
      .field {
        display: flex;
        flex-direction: column;
        gap: 6px;
        label { font-size: 13px; font-weight: 700; }
        input,
        select {
          padding: 10px 12px;
          border: 1.5px solid var(--mb-border);
          border-radius: 10px;
          font-size: 14px;
          font-family: inherit;
          background: #fff;
        }
      }
      .form-actions { display: flex; justify-content: flex-end; gap: 10px; }
      .prefs-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(270px, 1fr));
        gap: 18px;
      }
      .pref-card {
        padding: 20px;
        display: flex;
        flex-direction: column;
        gap: 12px;
      }
      .pref-top { display: flex; justify-content: space-between; gap: 8px; flex-wrap: wrap; }
      .dest-chip {
        background: var(--mb-primary-light);
        color: var(--mb-primary-dark);
        font-weight: 700;
        font-size: 13px;
        padding: 4px 11px;
        border-radius: 999px;
      }
      .type-chip {
        background: var(--mb-accent-light);
        color: var(--mb-accent-dark);
        font-weight: 700;
        font-size: 11.5px;
        padding: 4px 10px;
        border-radius: 999px;
      }
      .budget {
        strong { font-size: 19px; color: var(--mb-primary-dark); }
        span { font-size: 13px; color: var(--mb-text-muted); margin-left: 4px; }
      }
      .reco-count { font-size: 13px; color: var(--mb-text-muted); }
      .card-actions { display: flex; gap: 10px; margin-top: 4px; }
    `,
  ],
})
export class MesPreferencesComponent implements OnInit {
  private recoService = inject(RecommandationService);
  private auth = inject(AuthService);
  private notification = inject(NotificationService);

  destinations = TUNISIAN_DESTINATIONS;
  preferences: PreferenceResponse[] = [];
  loading = true;
  errorMessage = '';

  editingId: number | null = null;
  destination = '';
  typeHebergement = 'MAISON_HOTE';
  budgetMin = 100;
  budgetMax = 350;
  submitting = false;

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    const username = this.auth.getUsername();
    this.loading = true;
    this.errorMessage = '';

    this.recoService.listerPreferences().subscribe({
      next: (all) => {
        // MS5 n'a pas encore de route /voyageur/{id} : filtrage côté client sur l'utilisateur connecté
        this.preferences = all.filter(
          (p) => p.voyageurId?.toLowerCase() === username.toLowerCase()
        );
        this.loading = false;
      },
      error: (err) => {
        this.loading = false;
        this.errorMessage = extractErrorMessage(err);
      },
    });
  }

  startEdit(p: PreferenceResponse): void {
    this.editingId = p.idPreference;
    this.destination = p.destination;
    this.typeHebergement = p.typeHebergement;
    this.budgetMin = Number(p.budgetMin);
    this.budgetMax = Number(p.budgetMax);
  }

  resetForm(): void {
    this.editingId = null;
    this.destination = '';
    this.typeHebergement = 'MAISON_HOTE';
    this.budgetMin = 100;
    this.budgetMax = 350;
  }

  submit(): void {
    if (!this.destination.trim()) {
      this.notification.warning('Veuillez renseigner une destination.');
      return;
    }
    if (this.budgetMin > this.budgetMax) {
      this.notification.warning('Le budget minimum doit être inférieur ou égal au budget maximum.');
      return;
    }

    const payload = {
      voyageurId: this.auth.getUsername(),
      destination: this.destination.trim(),
      budgetMin: Number(this.budgetMin),
      budgetMax: Number(this.budgetMax),
      typeHebergement: this.typeHebergement,
    };

    this.submitting = true;
    const obs = this.editingId
      ? this.recoService.modifierPreference(this.editingId, payload)
      : this.recoService.creerPreference(payload);

    obs.subscribe({
      next: () => {
        this.submitting = false;
        this.notification.success(
          this.editingId ? 'Préférence mise à jour.' : 'Préférence enregistrée.'
        );
        this.resetForm();
        this.load();
      },
      error: (err) => {
        this.submitting = false;
        this.notification.error(extractErrorMessage(err));
      },
    });
  }

  remove(p: PreferenceResponse): void {
    this.recoService.supprimerPreference(p.idPreference).subscribe({
      next: () => {
        this.notification.success('Préférence supprimée.');
        this.load();
      },
      error: (err) => this.notification.error(extractErrorMessage(err)),
    });
  }

  formatPrice(v: number): string {
    return formatCurrencyTND(v);
  }
}
