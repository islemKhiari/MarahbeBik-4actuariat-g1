import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IconDirective } from '@coreui/icons-angular';
import { AuthService } from '../../../../core/auth/auth.service';
import { HebergementService } from '../../../../core/services/hebergement.service';
import { PrestationService } from '../../../../core/services/prestation.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { MaisonResponse } from '../../../../shared/models/hebergement.model';
import {
  CATEGORIES_PRESTATION,
  FormulaireOffre,
  OffreHote,
  PrestationDTO,
  getCategorieMeta,
} from '../../../../shared/models/prestation.model';
import { messagePrestation } from '../../../../shared/utilities/prestations';
import { formatDateFr } from '../../../../core/config/backoffice.config';
import { formatCurrencyTND } from '../../../../shared/utilities/format.utils';
import { BoPageHeaderComponent } from '../../shared/bo-page-header.component';
import { BoConfirmModalComponent } from '../../shared/confirm-modal.component';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';

@Component({
  selector: 'app-proprietaire-prestations',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    IconDirective,
    BoPageHeaderComponent,
    BoConfirmModalComponent,
    EmptyStateComponent,
  ],
  template: `
    <app-bo-page-header
      title="Mes prestations"
      subtitle="Créez, activez, suspendez et suivez les réservations des activités rattachées à vos hébergements (MS3)."
    >
      <button
        type="button"
        class="bo-btn bo-btn--primary"
        *ngIf="maisons().length > 0"
        (click)="ouvrirForm()"
      >
        <svg cIcon name="cil-plus" size="sm"></svg>
        Nouvelle prestation
      </button>
      <button type="button" class="bo-btn bo-btn--outline" (click)="chargerMaisons()" [disabled]="loading()">
        <svg cIcon name="cil-reload" size="sm"></svg>
        Actualiser
      </button>
    </app-bo-page-header>

    <div class="bo-alert bo-alert--danger mb-4" *ngIf="error()">
      <svg cIcon name="cil-warning" size="sm"></svg>
      <span>{{ error() }}</span>
    </div>

    <!-- Formulaire offre -->
    <div class="bo-card mb-4" *ngIf="formulaire">
      <div class="bo-card__head">
        <h2>{{ editingId ? 'Modifier la prestation' : 'Nouvelle prestation' }}</h2>
        <button type="button" class="bo-btn bo-btn--ghost bo-btn--sm" (click)="formulaire = undefined">Fermer</button>
      </div>
      <form class="bo-card__body" (ngSubmit)="enregistrer()">
        <div class="bo-form-grid">
          <div>
            <label class="bo-label" for="p-titre">Titre *</label>
            <input id="p-titre" name="titre" class="bo-input" style="width:100%" [(ngModel)]="formulaire.titre" required />
          </div>
          <div>
            <label class="bo-label" for="p-cat">Catégorie *</label>
            <select id="p-cat" name="categorie" class="bo-select" style="width:100%" [(ngModel)]="formulaire.categorie">
              <option *ngFor="let c of categories" [value]="c.value">{{ c.label }}</option>
            </select>
          </div>
          <div>
            <label class="bo-label" for="p-prix">Prix (DT) *</label>
            <input id="p-prix" name="prix" type="number" min="0" step="0.01" class="bo-input" style="width:100%" [(ngModel)]="formulaire.prix" required />
          </div>
          <div>
            <label class="bo-label" for="p-cap">Capacité max. *</label>
            <input id="p-cap" name="capaciteMax" type="number" min="1" class="bo-input" style="width:100%" [(ngModel)]="formulaire.capaciteMax" required />
          </div>
          <div>
            <label class="bo-label" for="p-date">Date & heure *</label>
            <input id="p-date" name="date" type="datetime-local" class="bo-input" style="width:100%" [(ngModel)]="formulaire.date" required />
          </div>
          <div>
            <label class="bo-label" for="p-maison">Hébergement rattaché *</label>
            <select
              id="p-maison"
              name="hebergementId"
              class="bo-select"
              style="width:100%"
              [(ngModel)]="formulaire.hebergementId"
              [disabled]="maisonFixe"
            >
              <option *ngFor="let m of maisons()" [ngValue]="m.id">{{ m.nom }}</option>
            </select>
          </div>
          <div class="bo-form-full">
            <label class="bo-label" for="p-desc">Description</label>
            <textarea id="p-desc" name="description" class="bo-textarea" rows="3" [(ngModel)]="formulaire.description"></textarea>
          </div>
        </div>
        <div class="bo-actions mt-3">
          <button type="button" class="bo-btn bo-btn--outline" (click)="formulaire = undefined" [disabled]="busy()">Annuler</button>
          <button type="submit" class="bo-btn bo-btn--primary" [disabled]="busy()">
            {{ busy() ? 'Enregistrement…' : 'Enregistrer' }}
          </button>
        </div>
      </form>
    </div>

    <div class="bo-card">
      <div class="bo-toolbar" *ngIf="maisons().length > 0">
        <label class="bo-label mb-0" for="select-maison">Hébergement :</label>
        <select
          id="select-maison"
          class="bo-select"
          [(ngModel)]="selectedMaisonId"
          (ngModelChange)="chargerOffres()"
        >
          <option *ngFor="let m of maisons()" [ngValue]="m.id">{{ m.nom }} ({{ m.ville }})</option>
        </select>
      </div>

      <div class="bo-loading" *ngIf="loading()">
        <div class="bo-spinner"></div>
        <span>Chargement de vos prestations…</span>
      </div>

      <div class="p-4" *ngIf="!loading() && maisons().length === 0">
        <app-empty-state
          icon="home_work"
          title="Aucun hébergement trouvé"
          message="Ajoutez d'abord un hébergement dans « Mes hébergements » avant de publier des prestations."
        />
      </div>

      <div class="p-4" *ngIf="!loading() && maisons().length > 0 && offres().length === 0">
        <app-empty-state
          icon="explore"
          title="Aucune prestation pour cet hébergement"
          message="Proposez une table d'hôtes, une excursion ou un atelier à vos voyageurs."
          actionLabel="Nouvelle prestation"
          (action)="ouvrirForm()"
        />
      </div>

      <div class="bo-table-wrap" *ngIf="!loading() && offres().length > 0">
        <table class="bo-table">
          <thead>
            <tr>
              <th>Titre</th>
              <th>Catégorie</th>
              <th>Prix</th>
              <th>Capacité</th>
              <th>Prochain créneau</th>
              <th>Inscrits</th>
              <th>État</th>
              <th class="text-end">Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let o of offres()">
              <td class="bo-cell-strong">{{ o.prestation.titre }}</td>
              <td><span class="bo-pill">{{ categorieLabel(o.prestation.categorie) }}</span></td>
              <td class="bo-nowrap">{{ formatPrix(o.prestation.prix) }}</td>
              <td>{{ o.prestation.capaciteMax }}</td>
              <td class="bo-nowrap bo-muted">{{ formatDate(o.prestation.date, true) }}</td>
              <td>{{ o.reservations.length }} rés.</td>
              <td>
                <span class="bo-pill" [class.bo-pill--active]="o.prestation.active" [class.bo-pill--inactive]="!o.prestation.active">
                  {{ o.prestation.active ? 'Active' : 'Suspendue' }}
                </span>
              </td>
              <td>
                <div class="bo-actions">
                  <button
                    type="button"
                    class="bo-btn bo-btn--sm"
                    [class.bo-btn--warning-soft]="o.prestation.active"
                    [class.bo-btn--success-soft]="!o.prestation.active"
                    [disabled]="busy()"
                    (click)="basculer(o.prestation)"
                  >
                    {{ o.prestation.active ? 'Suspendre' : 'Ouvrir' }}
                  </button>
                  <button type="button" class="bo-btn bo-btn--outline bo-btn--sm" (click)="ouvrirForm(o)">
                    <svg cIcon name="cil-pencil" size="sm"></svg>
                  </button>
                  <button type="button" class="bo-btn bo-btn--danger-soft bo-btn--sm" (click)="toDelete = o.prestation">
                    <svg cIcon name="cil-trash" size="sm"></svg>
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <app-bo-confirm-modal
      [visible]="!!toDelete"
      [title]="'Supprimer « ' + (toDelete?.titre || '') + ' »'"
      message="Cette prestation sera supprimée si aucune réservation n'est enregistrée dessus."
      confirmLabel="Supprimer"
      [busy]="busy()"
      (confirmed)="supprimer()"
      (cancelled)="toDelete = null"
    />
  `,
})
export class ProprietairePrestationsComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly hebergements = inject(HebergementService);
  private readonly api = inject(PrestationService);
  private readonly notification = inject(NotificationService);

  readonly categories = CATEGORIES_PRESTATION;
  readonly formatDate = formatDateFr;
  readonly formatPrix = formatCurrencyTND;

  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly maisons = signal<MaisonResponse[]>([]);
  readonly offres = signal<OffreHote[]>([]);

  selectedMaisonId = 0;
  formulaire?: FormulaireOffre;
  editingId?: number;
  maisonFixe = false;
  toDelete: PrestationDTO | null = null;

  ngOnInit(): void {
    this.chargerMaisons();
  }

  chargerMaisons(): void {
    const username = this.auth.getUsername();
    if (!username) {
      this.loading.set(false);
      return;
    }
    this.loading.set(true);
    this.error.set('');
    this.hebergements.parProprietaire(username).subscribe({
      next: (data) => {
        this.maisons.set(data);
        if (!this.selectedMaisonId || !data.some((m) => m.id === this.selectedMaisonId)) {
          this.selectedMaisonId = data[0]?.id ?? 0;
        }
        if (this.selectedMaisonId) this.chargerOffres();
        else this.loading.set(false);
      },
      error: (err) => {
        this.error.set(messagePrestation(err));
        this.loading.set(false);
      },
    });
  }

  chargerOffres(): void {
    if (!this.selectedMaisonId) return;
    this.loading.set(true);
    this.error.set('');
    this.api.tableauHote(this.selectedMaisonId).subscribe({
      next: (data) => {
        this.offres.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(messagePrestation(err));
        this.loading.set(false);
      },
    });
  }

  categorieLabel(cat: string): string {
    return getCategorieMeta(cat).label;
  }

  ouvrirForm(offre?: OffreHote): void {
    const p = offre?.prestation;
    this.editingId = p?.id;
    this.maisonFixe = !!offre?.reservations.length;
    this.formulaire = {
      titre: p?.titre ?? '',
      description: p?.description ?? '',
      hebergementId: p?.hebergementId ?? this.selectedMaisonId,
      categorie: p?.categorie ?? 'CULTURE',
      capaciteMax: p?.capaciteMax ?? 4,
      prix: p?.prix ?? 0,
      active: p?.active ?? true,
      date: p?.date ? p.date.slice(0, 16) : '',
      autresHoraires: [...(p?.autresHoraires ?? [])],
    };
  }

  enregistrer(): void {
    if (!this.formulaire) return;
    this.busy.set(true);
    this.api.enregistrer(this.formulaire, this.editingId).subscribe({
      next: () => {
        this.notification.success('Prestation enregistrée.');
        this.selectedMaisonId = this.formulaire!.hebergementId;
        this.formulaire = undefined;
        this.busy.set(false);
        this.chargerOffres();
      },
      error: (err) => {
        this.notification.error(messagePrestation(err));
        this.busy.set(false);
      },
    });
  }

  basculer(p: PrestationDTO): void {
    this.busy.set(true);
    this.api.activer(p.id, !p.active).subscribe({
      next: () => {
        this.notification.success(p.active ? 'Prestation suspendue.' : 'Prestation ouverte.');
        this.busy.set(false);
        this.chargerOffres();
      },
      error: (err) => {
        this.notification.error(messagePrestation(err));
        this.busy.set(false);
      },
    });
  }

  supprimer(): void {
    if (!this.toDelete) return;
    const id = this.toDelete.id;
    this.busy.set(true);
    this.api.supprimer(id).subscribe({
      next: () => {
        this.notification.success('Prestation supprimée.');
        this.toDelete = null;
        this.busy.set(false);
        this.chargerOffres();
      },
      error: (err) => {
        this.notification.error(messagePrestation(err));
        this.toDelete = null;
        this.busy.set(false);
      },
    });
  }
}

