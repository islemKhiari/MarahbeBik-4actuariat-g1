import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IconDirective } from '@coreui/icons-angular';
import { AuthService } from '../../../../core/auth/auth.service';
import { HebergementService } from '../../../../core/services/hebergement.service';
import { NotificationService } from '../../../../core/services/notification.service';
import {
  ChambreRequest,
  MaisonRequest,
  MaisonResponse,
  TYPE_CHAMBRE_LABELS,
  TypeChambre,
} from '../../../../shared/models/hebergement.model';
import {
  FALLBACK_STAY_IMAGE,
  extractErrorMessage,
  formatCurrencyTND,
} from '../../../../shared/utilities/format.utils';
import { BoPageHeaderComponent } from '../../shared/bo-page-header.component';
import { BoConfirmModalComponent } from '../../shared/confirm-modal.component';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';

@Component({
  selector: 'app-proprietaire-hebergements',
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
      title="Mes hébergements"
      subtitle="Ajoutez, modifiez et gérez les chambres de vos maisons d'hôtes."
    >
      <button type="button" class="bo-btn bo-btn--primary" (click)="ouvrirCreation()">
        <svg cIcon name="cil-plus" size="sm"></svg>
        Ajouter un hébergement
      </button>
      <button type="button" class="bo-btn bo-btn--outline" (click)="charger()" [disabled]="loading()">
        <svg cIcon name="cil-reload" size="sm"></svg>
        Actualiser
      </button>
    </app-bo-page-header>

    <div class="bo-alert bo-alert--danger mb-4" *ngIf="error()">
      <svg cIcon name="cil-warning" size="sm"></svg>
      <span>{{ error() }}</span>
    </div>

    <!-- Formulaire maison -->
    <div class="bo-card mb-4" *ngIf="formVisible">
      <div class="bo-card__head">
        <h2>{{ editingMaisonId ? 'Modifier l’hébergement' : 'Nouvel hébergement' }}</h2>
        <button type="button" class="bo-btn bo-btn--ghost bo-btn--sm" (click)="fermerForm()">Fermer</button>
      </div>
      <form class="bo-card__body" (ngSubmit)="enregistrerMaison()">
        <div class="bo-form-grid">
          <div>
            <label class="bo-label" for="m-nom">Nom *</label>
            <input id="m-nom" name="nom" class="bo-input" style="width:100%" [(ngModel)]="form.nom" required />
          </div>
          <div>
            <label class="bo-label" for="m-ville">Ville *</label>
            <input id="m-ville" name="ville" class="bo-input" style="width:100%" [(ngModel)]="form.ville" required />
          </div>
          <div class="bo-form-full">
            <label class="bo-label" for="m-adresse">Adresse *</label>
            <input id="m-adresse" name="adresse" class="bo-input" style="width:100%" [(ngModel)]="form.adresse" required />
          </div>
          <div class="bo-form-full">
            <label class="bo-label" for="m-desc">Description</label>
            <textarea id="m-desc" name="description" class="bo-textarea" rows="3" [(ngModel)]="form.description"></textarea>
          </div>
          <div class="bo-form-full">
            <label class="bo-label" for="m-photo">URL photo principale (optionnel)</label>
            <input id="m-photo" name="photoUrl" class="bo-input" style="width:100%" [(ngModel)]="photoUrl" placeholder="https://..." />
          </div>
        </div>
        <div class="bo-actions mt-3">
          <button type="button" class="bo-btn bo-btn--outline" (click)="fermerForm()" [disabled]="busy()">Annuler</button>
          <button type="submit" class="bo-btn bo-btn--primary" [disabled]="busy()">
            {{ busy() ? 'Enregistrement…' : (editingMaisonId ? 'Enregistrer les modifications' : 'Créer l’hébergement') }}
          </button>
        </div>
      </form>
    </div>

    <!-- Formulaire chambre -->
    <div class="bo-card mb-4" *ngIf="chambreMaison">
      <div class="bo-card__head">
        <h2>Ajouter une chambre — {{ chambreMaison.nom }}</h2>
        <button type="button" class="bo-btn bo-btn--ghost bo-btn--sm" (click)="chambreMaison = null">Fermer</button>
      </div>
      <form class="bo-card__body" (ngSubmit)="enregistrerChambre()">
        <div class="bo-form-grid">
          <div>
            <label class="bo-label" for="c-nom">Nom de la chambre *</label>
            <input id="c-nom" name="cNom" class="bo-input" style="width:100%" [(ngModel)]="chambreForm.nom" required />
          </div>
          <div>
            <label class="bo-label" for="c-type">Type *</label>
            <select id="c-type" name="cType" class="bo-select" style="width:100%" [(ngModel)]="chambreForm.type">
              <option *ngFor="let t of typesChambre" [value]="t">{{ typeLabels[t] }}</option>
            </select>
          </div>
          <div>
            <label class="bo-label" for="c-cap">Capacité *</label>
            <input id="c-cap" name="cCap" type="number" min="1" class="bo-input" style="width:100%" [(ngModel)]="chambreForm.capacite" required />
          </div>
          <div>
            <label class="bo-label" for="c-prix">Prix par nuit (DT) *</label>
            <input id="c-prix" name="cPrix" type="number" min="0" step="0.01" class="bo-input" style="width:100%" [(ngModel)]="chambreForm.prixParNuit" required />
          </div>
        </div>
        <div class="bo-actions mt-3">
          <button type="button" class="bo-btn bo-btn--outline" (click)="chambreMaison = null" [disabled]="busy()">Annuler</button>
          <button type="submit" class="bo-btn bo-btn--primary" [disabled]="busy()">
            {{ busy() ? 'Ajout…' : 'Ajouter la chambre' }}
          </button>
        </div>
      </form>
    </div>

    <!-- Liste des hébergements -->
    <div class="bo-card">
      <div class="bo-loading" *ngIf="loading()">
        <div class="bo-spinner"></div>
        <span>Chargement de vos hébergements…</span>
      </div>

      <div class="p-4" *ngIf="!loading() && maisons().length === 0">
        <app-empty-state
          icon="home_work"
          title="Aucun hébergement enregistré"
          message="Commencez par ajouter votre première maison d'hôtes pour recevoir des réservations."
          actionLabel="Ajouter un hébergement"
          (action)="ouvrirCreation()"
        />
      </div>

      <div class="bo-table-wrap" *ngIf="!loading() && maisons().length > 0">
        <table class="bo-table">
          <thead>
            <tr>
              <th>Hébergement</th>
              <th>Ville & Adresse</th>
              <th>Chambres</th>
              <th>Tarif min.</th>
              <th class="text-end">Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let m of maisons()">
              <td>
                <div style="display:flex;align-items:center;gap:12px;">
                  <img class="bo-thumb" [src]="m.photos[0] || fallbackImg" [alt]="m.nom" />
                  <div>
                    <div class="bo-cell-strong">{{ m.nom }}</div>
                    <div class="bo-cell-sub">#{{ m.id }}</div>
                  </div>
                </div>
              </td>
              <td>
                <div>{{ m.ville }}</div>
                <div class="bo-cell-sub">{{ m.adresse }}</div>
              </td>
              <td>
                <div class="bo-cell-strong">{{ m.chambres.length || 0 }} chambre(s)</div>
                <div class="bo-cell-sub" *ngFor="let c of m.chambres">
                  {{ c.nom }} ({{ typeLabels[c.type] }}, {{ c.capacite }} pers., {{ formatPrix(c.prixParNuit) }})
                </div>
              </td>
              <td class="bo-nowrap bo-cell-strong">
                {{ getPrixMin(m) !== null ? formatPrix(getPrixMin(m)) : '—' }}
              </td>
              <td>
                <div class="bo-actions">
                  <button type="button" class="bo-btn bo-btn--success-soft bo-btn--sm" (click)="ouvrirChambre(m)">
                    + Chambre
                  </button>
                  <button type="button" class="bo-btn bo-btn--outline bo-btn--sm" (click)="ouvrirEdition(m)">
                    <svg cIcon name="cil-pencil" size="sm"></svg>
                  </button>
                  <button type="button" class="bo-btn bo-btn--danger-soft bo-btn--sm" (click)="toDelete = m">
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
      [title]="'Supprimer « ' + (toDelete?.nom || '') + ' »'"
      message="Cette action supprimera définitivement votre hébergement et ses chambres associées."
      confirmLabel="Supprimer"
      [busy]="busy()"
      (confirmed)="supprimerMaison()"
      (cancelled)="toDelete = null"
    />
  `,
})
export class ProprietaireHebergementsComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly hebergementService = inject(HebergementService);
  private readonly notification = inject(NotificationService);

  readonly fallbackImg = FALLBACK_STAY_IMAGE;
  readonly formatPrix = formatCurrencyTND;
  readonly typeLabels = TYPE_CHAMBRE_LABELS;
  readonly typesChambre: TypeChambre[] = ['SIMPLE', 'DOUBLE', 'SUITE', 'FAMILIALE'];

  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly maisons = signal<MaisonResponse[]>([]);

  formVisible = false;
  editingMaisonId: number | null = null;
  photoUrl = '';
  form: MaisonRequest = { nom: '', description: '', ville: '', adresse: '', photos: [], proprietaireId: '' };

  chambreMaison: MaisonResponse | null = null;
  chambreForm: ChambreRequest = { nom: '', type: 'DOUBLE', capacite: 2, prixParNuit: 150, equipementIds: [] };

  toDelete: MaisonResponse | null = null;

  ngOnInit(): void {
    this.charger();
  }

  charger(): void {
    const username = this.auth.getUsername();
    if (!username) {
      this.loading.set(false);
      return;
    }
    this.loading.set(true);
    this.error.set('');
    this.hebergementService.parProprietaire(username).subscribe({
      next: (data) => {
        this.maisons.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(extractErrorMessage(err));
        this.loading.set(false);
      },
    });
  }

  getPrixMin(m: MaisonResponse): number | null {
    return this.hebergementService.getPrixMinimum(m);
  }

  ouvrirCreation(): void {
    this.editingMaisonId = null;
    this.photoUrl = '';
    this.form = {
      nom: '',
      description: '',
      ville: '',
      adresse: '',
      photos: [],
      proprietaireId: this.auth.getUsername(),
    };
    this.chambreMaison = null;
    this.formVisible = true;
  }

  ouvrirEdition(m: MaisonResponse): void {
    this.editingMaisonId = m.id;
    this.photoUrl = m.photos?.[0] ?? '';
    this.form = {
      nom: m.nom,
      description: m.description ?? '',
      ville: m.ville,
      adresse: m.adresse,
      photos: [...(m.photos ?? [])],
      proprietaireId: this.auth.getUsername(),
    };
    this.chambreMaison = null;
    this.formVisible = true;
  }

  fermerForm(): void {
    this.formVisible = false;
    this.editingMaisonId = null;
  }

  enregistrerMaison(): void {
    if (!this.form.nom.trim() || !this.form.ville.trim() || !this.form.adresse.trim()) {
      this.notification.warning('Veuillez renseigner le nom, la ville et l’adresse.');
      return;
    }
    const payload: MaisonRequest = {
      ...this.form,
      proprietaireId: this.auth.getUsername(),
      photos: this.photoUrl.trim() ? [this.photoUrl.trim()] : [],
    };
    this.busy.set(true);
    const req$ = this.editingMaisonId
      ? this.hebergementService.modifierMaison(this.editingMaisonId, payload)
      : this.hebergementService.creerMaison(payload);

    req$.subscribe({
      next: () => {
        this.notification.success(
          this.editingMaisonId ? 'Hébergement mis à jour.' : 'Hébergement créé.'
        );
        this.fermerForm();
        this.busy.set(false);
        this.charger();
      },
      error: (err) => {
        this.notification.error(extractErrorMessage(err));
        this.busy.set(false);
      },
    });
  }

  ouvrirChambre(m: MaisonResponse): void {
    this.formVisible = false;
    this.chambreMaison = m;
    this.chambreForm = { nom: '', type: 'DOUBLE', capacite: 2, prixParNuit: 150, equipementIds: [] };
  }

  enregistrerChambre(): void {
    if (!this.chambreMaison || !this.chambreForm.nom.trim()) return;
    this.busy.set(true);
    this.hebergementService.creerChambre(this.chambreMaison.id, this.chambreForm).subscribe({
      next: () => {
        this.notification.success('Chambre ajoutée.');
        this.chambreMaison = null;
        this.busy.set(false);
        this.charger();
      },
      error: (err) => {
        this.notification.error(extractErrorMessage(err));
        this.busy.set(false);
      },
    });
  }

  supprimerMaison(): void {
    if (!this.toDelete) return;
    const cible = this.toDelete;
    this.busy.set(true);
    this.hebergementService.supprimerMaison(cible.id).subscribe({
      next: () => {
        this.maisons.update((list) => list.filter((m) => m.id !== cible.id));
        this.notification.success(`Hébergement « ${cible.nom} » supprimé.`);
        this.toDelete = null;
        this.busy.set(false);
      },
      error: (err) => {
        this.notification.error(extractErrorMessage(err));
        this.toDelete = null;
        this.busy.set(false);
      },
    });
  }
}

