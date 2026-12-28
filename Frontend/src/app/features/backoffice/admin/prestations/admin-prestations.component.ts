import { VeillePrestationsComponent } from '../../../../shared/components/prestation-card/veille-prestations.component';
import { ControlePrestationDirective } from '../../../../shared/components/prestation-card/controle-prestation.directive';
import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin, timeout } from 'rxjs';
import { StatistiquesPrestationsComponent } from '../../../../shared/components/prestation-card/statistiques-prestations.component';
import { PhotoPrestationComponent } from '../../../../shared/components/prestation-card/photo-prestation.component';
import { prochain, montant, normaliser, messagePrestation } from '../../../../shared/utilities/prestations';
import { IconDirective } from '@coreui/icons-angular';
import { PrestationService } from '../../../../core/services/prestation.service';
import { NotificationService } from '../../../../core/services/notification.service';
import {
  CATEGORIES_PRESTATION,
  PrestationDTO,
  ReservationPrestationDTO,
  getCategorieMeta,
} from '../../../../shared/models/prestation.model';
import { formatDateFr } from '../../../../core/config/backoffice.config';
import { BoPageHeaderComponent } from '../../shared/bo-page-header.component';
import { BoConfirmModalComponent } from '../../shared/confirm-modal.component';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';

@Component({
  selector: 'app-admin-prestations',
  standalone: true,
  imports: [
    VeillePrestationsComponent, ControlePrestationDirective, StatistiquesPrestationsComponent, PhotoPrestationComponent, CommonModule,
    FormsModule,
    IconDirective,
    BoPageHeaderComponent,
    BoConfirmModalComponent,
    StatusBadgeComponent,
    EmptyStateComponent,
  ],
  styles:[`
    .navigation-prestations{display:flex;flex-wrap:wrap;gap:5px}
    .navigation-prestations span{display:inline-block;padding:2px 8px;margin-left:4px;background:#e7f1f8;color:#174b6a;border-radius:14px;font-size:12px}
    .identite{display:flex;align-items:center;gap:12px;min-width:200px;white-space:normal}
    .identite app-photo-prestation{display:block;flex:none;width:68px;height:54px;border-radius:10px;overflow:hidden}
    .bo-table td{vertical-align:middle}
    #decision-prestation{display:grid;gap:12px;scroll-margin-top:90px}
    #decision-prestation label{display:grid;gap:6px}
  `],
  template: `
    <app-bo-page-header
      title="Prestations"
      subtitle="Suivez les inscriptions, vérifiez les activités et gérez les suspensions."
    >
      <button type="button" class="bo-btn bo-btn--outline" (click)="charger()" [disabled]="loading() || busy()">
        <svg cIcon name="cil-reload" size="sm"></svg>
        Actualiser
      </button>
    </app-bo-page-header>

    <div class="bo-alert bo-alert--danger mb-4" *ngIf="error()">
      <svg cIcon name="cil-warning" size="sm"></svg>
      <span>{{ error() }}</span>
    </div>

    <nav class="bo-tabs mb-3 navigation-prestations" aria-label="Gestion des prestations">
      @for (item of vues; track item.id) {
        <button type="button" class="bo-tab" [class.active]="tab()===item.id" [attr.aria-pressed]="tab()===item.id"
          [disabled]="busy()" (click)="tab.set(item.id);decision=null">
          {{ item.titre }}
          @if(item.id==='offres'){ <span>{{ prestations().length }}</span> }
          @if(item.id==='reservations'){ <span>{{ reservations().length }}</span> }
        </button>
      }
    </nav>
    @if (loading() && (tab()==='meteo' || tab()==='stats')) {
      <div class="bo-loading" role="status">Chargement des activités…</div>
    }
    @if (!error() && !loading()) {
      @if(tab()==='meteo'){<app-veille-prestations [offres]="offres()" />}
      @if(tab()==='stats'){<app-statistiques-prestations [offres]="offres()" />}
      @if (decision; as p) {
        <section id="decision-prestation" class="bo-card p-3 mb-3">
          <strong>{{ p.motifSuspension ? 'Lever la suspension' : 'Suspendre les nouvelles inscriptions' }} · {{ p.titre }}</strong>
          @if (!p.motifSuspension) {
            <label>Motif communiqué à l’hôte
              <input class="bo-input" [mbControle]="motif.trim().length < 5 ? 'Précisez la raison en 5 caractères minimum.' : ''" succes="Motif valide" maxlength="300" [(ngModel)]="motif" [disabled]="busy()" />
            </label>
            <small>{{ motif.trim().length }}/300 · 5 caractères minimum. Les réservations confirmées restent valables.</small>
          } @else { <p>{{ p.motifSuspension }} · La levée respecte le choix d’ouverture de l’hôte.</p> }
          <div class="bo-actions mt-2">
            <button class="bo-btn bo-btn--primary" [disabled]="busy() || (!p.motifSuspension && motif.trim().length < 5)" (click)="moderer(p)">Confirmer</button>
            <button class="bo-btn bo-btn--outline" [disabled]="busy()" (click)="decision = null">Retour</button>
          </div>
        </section>
      }
    }

    <div class="bo-card" *ngIf="!error() && tab() === 'offres'">
      <div class="bo-toolbar">
        <input
          type="search"
          class="bo-input"
          [(ngModel)]="searchTerm"
          placeholder="Rechercher une prestation…"
          aria-label="Rechercher une prestation"
        />
        <select class="bo-select" [(ngModel)]="etat" aria-label="État des activités">
          <option value="">Tous les états</option>
          <option>Ouverte</option><option>Suspendue</option><option>Fermée</option>
        </select>
        <select class="bo-select" [(ngModel)]="filterCategorie" aria-label="Filtrer par catégorie">
          <option value="">Toutes les catégories</option>
          <option *ngFor="let c of categories" [value]="c.value">{{ c.label }}</option>
        </select>
      </div>

      <div class="bo-loading" *ngIf="loading()">
        <div class="bo-spinner"></div>
        <span>Chargement des prestations…</span>
      </div>

      <div class="p-4" *ngIf="!loading() && filteredPrestations.length === 0">
        <app-empty-state
          icon="explore"
          title="Aucune prestation"
          [message]="prestations().length ? 'Essayez un autre titre ou effacez les filtres.' : 'Les nouvelles prestations apparaîtront ici.'"
          [actionLabel]="prestations().length ? 'Effacer les filtres' : ''" (action)="searchTerm='';etat='';filterCategorie=''"
        />
      </div>

      <div class="bo-table-wrap" *ngIf="!loading() && filteredPrestations.length > 0">
        <table class="bo-table">
          <thead>
            <tr>
              <th>Titre</th>
              <th>Catégorie</th>
              <th>Hébergement</th>
              <th>Prix</th>
              <th>Capacité</th>
              <th>État et disponibilité</th>
              <th class="text-end">Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let p of filteredPrestations">
              <td>
                <div class="identite">
                  <app-photo-prestation [url]="p.infos?.photos?.[0]" [categorie]="p.categorie" [titre]="p.titre" />
                  <div><div class="bo-cell-strong">{{ p.titre }}</div>
                    <div class="bo-cell-sub">N° {{ p.id }}</div></div>
                </div>
              </td>
              <td><span class="bo-pill">{{ categorieLabel(p.categorie) }}</span></td>
              <td>Maison #{{ p.hebergementId }}</td>
              <td class="bo-nowrap bo-cell-strong">{{ formatPrix(p.prix) }}</td>
              <td>{{ p.capaciteMax }} pl.</td>
              <td>
                <b>{{ statut(p) }}</b>
                <div class="bo-cell-sub">{{ p.motifSuspension || (prochain(p) ? formatDate(prochain(p)!.date,true) : 'Aucun créneau libre') }}</div>
              </td>
              <td>
                <div class="bo-actions">
                  <button type="button" class="bo-btn bo-btn--outline bo-btn--sm" [disabled]="busy()"
                    (click)="decision=p; motif=''; afficherDecision()">{{ p.motifSuspension ? 'Lever' : 'Suspendre' }}</button>
                  <button [disabled]="busy() || reservees().has(p.id)" aria-label="Supprimer la prestation"
                    type="button"
                    class="bo-btn bo-btn--danger-soft bo-btn--sm"
                    (click)="toDelete = p"
                    title="Supprimer la prestation"
                  >
                    <svg cIcon name="cil-trash" size="sm"></svg>
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div class="bo-card" *ngIf="!error() && tab() === 'reservations'">
      <div class="bo-loading" *ngIf="loading()">
        <div class="bo-spinner"></div>
      </div>

      <div class="bo-toolbar">
        <input class="bo-input" type="search" aria-label="Chercher une réservation" placeholder="Voyageur, activité, référence…" [(ngModel)]="recherche" />
        <select class="bo-select" aria-label="Filtrer les réservations" [(ngModel)]="filtre">
          <option value="">Tous les statuts</option><option value="CONFIRMEE">Confirmées</option>
          <option value="ANNULEE">Annulées</option><option value="TERMINEE">Terminées</option>
        </select>
      </div>
      <div class="p-4" *ngIf="!loading() && inscriptions.length === 0">
        <app-empty-state
          icon="confirmation_number"
          title="Aucune réservation"
          [message]="reservations().length ? 'Aucune réservation ne correspond aux filtres.' : 'Les réservations des voyageurs apparaîtront ici.'"
          [actionLabel]="reservations().length ? 'Effacer les filtres' : ''" (action)="recherche='';filtre=''"
        />
      </div>

      <div class="bo-table-wrap" *ngIf="!loading() && inscriptions.length > 0">
        <table class="bo-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Prestation</th>
              <th>Voyageur</th>
              <th>Places</th>
              <th>Créneau</th>
              <th>Total</th>
              <th>Statut</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let r of inscriptions">
              <td class="bo-muted">#{{ r.id }}</td>
              <td class="bo-cell-strong">{{ r.titre }}</td>
              <td>{{ r.nomVoyageur || '—' }}</td>
              <td>{{ r.nombrePlaces }} @if(r.invites.length){<small>dont {{ r.invites.length }} invité{{ r.invites.length>1 ? 's' : '' }}</small>}</td>
              <td class="bo-nowrap bo-muted">{{ formatDate(r.creneau, true) }}</td>
              <td class="bo-nowrap bo-cell-strong">{{ formatPrix(r.prixTotal) }}</td>
              <td><app-status-badge [status]="etatInscription(r)"></app-status-badge>
                @if (r.historique.length) {
                  <details><summary>Historique</summary>
                    @for (h of r.historique; track $index) {
                      <p>{{ h.instantAction | date:'dd/MM/yy HH:mm' }} · {{ h.action }} · {{ h.places }} pl. · {{ formatPrix(h.montant) }}</p>
                    }
                  </details>
                }</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <app-bo-confirm-modal
      [visible]="!!toDelete"
      [title]="'Supprimer « ' + (toDelete?.titre || '') + ' »'"
      message="Cette prestation sera supprimée si aucune réservation n'y est rattachée."
      confirmLabel="Supprimer"
      [busy]="busy()"
      (confirmed)="supprimer()"
      (cancelled)="toDelete = null"
    />
  `,
})
export class AdminPrestationsComponent implements OnInit {
  private readonly api = inject(PrestationService);
  private readonly notification = inject(NotificationService);

  readonly categories = CATEGORIES_PRESTATION;
  readonly formatDate = formatDateFr;
  readonly formatPrix = montant;
  readonly prochain = prochain;
  readonly reservees = computed(() => new Set(this.reservations().map(r=>r.prestationId)));
  readonly offres = computed(() => {
    const parOffre = new Map<number, ReservationPrestationDTO[]>();
    for (const r of this.reservations()) {
      if (!parOffre.has(r.prestationId)) parOffre.set(r.prestationId,[]);
      parOffre.get(r.prestationId)!.push(r);
    }
    return this.prestations().map(prestation => ({prestation, reservations:parOffre.get(prestation.id) ?? []}));
  });
  etat = '';
  recherche = '';
  filtre = '';
  decision: PrestationDTO | null = null;
  motif = '';

  statut(p: PrestationDTO) { return p.motifSuspension ? 'Suspendue' : p.active ? 'Ouverte' : 'Fermée'; }
  etatInscription(r: ReservationPrestationDTO) { return r.statut === 'CONFIRMEE' && r.terminee ? 'TERMINEE' : r.statut; }
  get inscriptions() {
    const q = normaliser(this.recherche);
    return this.reservations().filter(r => (!this.filtre || this.etatInscription(r) === this.filtre)
      && normaliser([r.titre,r.nomVoyageur,r.id].join(' ')).includes(q));
  }
  afficherDecision() {
    setTimeout(() => document.getElementById('decision-prestation')?.scrollIntoView({block:'center'}));
  }
  moderer(p:PrestationDTO) {
    if (this.busy()) return;
    this.busy.set(true);
    this.api.moderer(p.id,!p.motifSuspension,this.motif.trim()).pipe(timeout(15000)).subscribe({
      next: () => {
        this.busy.set(false);
        this.notification.success('Décision enregistrée.');
        this.charger();
      },
      error: err => { this.busy.set(false); this.notification.error(messagePrestation(err)); }
    });
  }

  readonly vues=[
    {id:'offres',titre:'Prestations'}, {id:'reservations',titre:'Réservations'},
    {id:'meteo',titre:'Météo · 48 h'}, {id:'stats',titre:'Statistiques'}
  ] as const;
  readonly tab = signal<'offres' | 'reservations' | 'meteo' | 'stats'>('offres');
  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly error = signal('');
  readonly prestations = signal<PrestationDTO[]>([]);
  readonly reservations = signal<ReservationPrestationDTO[]>([]);

  searchTerm = '';
  filterCategorie = '';
  toDelete: PrestationDTO | null = null;

  ngOnInit(): void {
    this.charger();
  }

  charger(): void {
    this.decision = null;
    this.loading.set(true);
    this.error.set('');
    forkJoin({
      offres: this.api.supervision(),
      reservations: this.api.listerToutesReservationsPrestations(),
    }).pipe(timeout(15000)).subscribe({
      next: ({ offres, reservations }) => {
        this.prestations.set(offres);
        this.reservations.set(reservations);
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

  get filteredPrestations(): PrestationDTO[] {
    const q = normaliser(this.searchTerm);
    return this.prestations().filter((p) => {
      if (this.etat && this.statut(p) !== this.etat) return false;
      if (this.filterCategorie && p.categorie !== this.filterCategorie) return false;
      if (q) {
        const hay = normaliser(`${p.titre} ${p.description ?? ''} ${p.hebergementId} #${p.id}`);
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  supprimer(): void {
    if (!this.toDelete || this.busy()) return;
    const cible = this.toDelete;
    this.busy.set(true);
    this.api.supprimer(cible.id).subscribe({
      next: () => {
        this.prestations.update((list) => list.filter((p) => p.id !== cible.id));
        this.notification.success(`Prestation « ${cible.titre} » supprimée.`);
        this.toDelete = null;
        this.busy.set(false);
      },
      error: (err) => {
        this.notification.error(
          err?.status === 409
            ? 'Cette prestation a déjà des réservations et ne peut pas être supprimée.'
            : messagePrestation(err)
        );
        this.toDelete = null;
        this.busy.set(false);
      },
    });
  }
}

