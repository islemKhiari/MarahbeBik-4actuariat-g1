import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IconDirective } from '@coreui/icons-angular';
import { AuthService } from '../../../../core/auth/auth.service';
import { HebergementService } from '../../../../core/services/hebergement.service';
import { ReservationService } from '../../../../core/services/reservation.service';
import { MaisonResponse } from '../../../../shared/models/hebergement.model';
import { JourCalendrierResponse } from '../../../../shared/models/reservation.model';
import { extractErrorMessage } from '../../../../shared/utilities/format.utils';
import { BoPageHeaderComponent } from '../../shared/bo-page-header.component';

interface JourCalendrier {
  jour: number | null;
  dateIso: string | null;
  statut: string | null;
  reservationId: number | null;
  motif: string | null;
}

const JOURS_SEMAINE = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];

@Component({
  selector: 'app-proprietaire-calendrier',
  standalone: true,
  imports: [CommonModule, FormsModule, IconDirective, BoPageHeaderComponent],
  styles: [`
    .cal-grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px; }
    .cal-head { text-align: center; font-weight: 600; font-size: .8rem; color: var(--cui-secondary-color, #6c757d); padding: 4px 0; }
    .cal-cell { min-height: 64px; border: 1px solid #e4e7ea; border-radius: 6px; padding: 4px; font-size: .75rem; }
    .cal-cell--vide { border: none; background: transparent; }
    .cal-cell--libre { background: #e8f5e9; }
    .cal-cell--reserve { background: #ffebee; }
    .cal-cell--bloque { background: #fff3e0; }
    .cal-num { font-weight: 600; }
    .cal-info { font-size: .65rem; line-height: 1.2; margin-top: 2px; overflow: hidden; }
    .legend { display: flex; gap: 16px; align-items: center; font-size: .8rem; }
    .legend span { display: inline-flex; align-items: center; gap: 6px; }
    .dot { width: 12px; height: 12px; border-radius: 3px; display: inline-block; }
  `],
  template: `
    <app-bo-page-header
      title="Calendrier des réservations"
      subtitle="Visualisez les jours réservés et bloqués de vos chambres."
    />

    <div class="bo-alert bo-alert--danger mb-4" *ngIf="error()">
      <svg cIcon name="cil-warning" size="sm"></svg>
      <span>{{ error() }}</span>
    </div>

    <div class="bo-card mb-4">
      <div class="bo-card__body">
        <div class="bo-form-grid">
          <div>
            <label class="bo-label" for="cal-maison">Hébergement *</label>
            <select id="cal-maison" class="bo-select" style="width:100%"
                    [(ngModel)]="maisonId" (ngModelChange)="onMaisonChange()">
              <option [ngValue]="null" disabled>Sélectionner…</option>
              <option *ngFor="let m of maisons()" [ngValue]="m.id">{{ m.nom }} ({{ m.ville }})</option>
            </select>
          </div>
          <div>
            <label class="bo-label" for="cal-chambre">Chambre *</label>
            <select id="cal-chambre" class="bo-select" style="width:100%"
                    [(ngModel)]="chambreId" (ngModelChange)="chargerCalendrier()"
                    [disabled]="!chambres().length">
              <option [ngValue]="null" disabled>Sélectionner…</option>
              <option *ngFor="let c of chambres()" [ngValue]="c.id">{{ c.nom }}</option>
            </select>
          </div>
        </div>
      </div>
    </div>

    <div class="bo-card" *ngIf="chambreId">
      <div class="bo-card__head" style="display:flex;align-items:center;justify-content:space-between;">
        <h2>{{ titreMois() }}</h2>
        <div class="bo-actions">
          <button type="button" class="bo-btn bo-btn--outline bo-btn--sm" (click)="moisPrecedent()">
            <svg cIcon name="cil-chevron-left" size="sm"></svg>
          </button>
          <button type="button" class="bo-btn bo-btn--outline bo-btn--sm" (click)="moisSuivant()">
            <svg cIcon name="cil-chevron-right" size="sm"></svg>
          </button>
        </div>
      </div>
      <div class="bo-card__body">
        <div class="legend mb-3">
          <span><i class="dot" style="background:#e8f5e9;border:1px solid #a5d6a7"></i> Libre</span>
          <span><i class="dot" style="background:#ffebee;border:1px solid #ef9a9a"></i> Réservé</span>
          <span><i class="dot" style="background:#fff3e0;border:1px solid #ffcc80"></i> Bloqué</span>
        </div>

        <div class="bo-loading" *ngIf="loading()">
          <div class="bo-spinner"></div>
          <span>Chargement du calendrier…</span>
        </div>

        <div class="cal-grid" *ngIf="!loading()">
          <div class="cal-head" *ngFor="let j of joursSemaine">{{ j }}</div>
          <div *ngFor="let c of cellules()"
               class="cal-cell"
               [class.cal-cell--vide]="c.jour === null"
               [class.cal-cell--libre]="c.statut === 'LIBRE'"
               [class.cal-cell--reserve]="c.statut === 'RESERVE'"
               [class.cal-cell--bloque]="c.statut === 'BLOQUE'"
               [title]="tooltip(c)">
            <ng-container *ngIf="c.jour !== null">
              <div class="cal-num">{{ c.jour }}</div>
              <div class="cal-info" *ngIf="c.statut === 'RESERVE'">Réservé #{{ c.reservationId }}</div>
              <div class="cal-info" *ngIf="c.statut === 'BLOQUE'">Bloqué</div>
            </ng-container>
          </div>
        </div>
      </div>
    </div>

    <div class="p-4" *ngIf="!maisonId">
      <p class="bo-cell-sub">Sélectionnez un hébergement et une chambre pour afficher son calendrier.</p>
    </div>
  `,
})
export class ProprietaireCalendrierComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly hebergementService = inject(HebergementService);
  private readonly reservationService = inject(ReservationService);

  readonly joursSemaine = JOURS_SEMAINE;

  readonly maisons = signal<MaisonResponse[]>([]);
  readonly chambres = signal<MaisonResponse['chambres']>([]);
  readonly jours = signal<JourCalendrierResponse[]>([]);
  readonly loading = signal(false);
  readonly error = signal('');

  maisonId: number | null = null;
  chambreId: number | null = null;
  readonly moisCourant = signal(new Date(new Date().getFullYear(), new Date().getMonth(), 1));

  readonly titreMois = computed(() =>
    new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' }).format(this.moisCourant())
  );

  readonly cellules = computed<JourCalendrier[]>(() => {
    const map = new Map<string, JourCalendrierResponse>();
    this.jours().forEach((j) => map.set(j.date, j));
    const mois = this.moisCourant();
    const annee = mois.getFullYear();
    const moisIndex = mois.getMonth();
    const nbJours = new Date(annee, moisIndex + 1, 0).getDate();
    // semaine commence le lundi : décalage 0=lundi ... 6=dimanche
    const decalage = (new Date(annee, moisIndex, 1).getDay() + 6) % 7;
    const cellules: JourCalendrier[] = [];
    for (let i = 0; i < decalage; i++) {
      cellules.push({ jour: null, dateIso: null, statut: null, reservationId: null, motif: null });
    }
    for (let d = 1; d <= nbJours; d++) {
      const dateIso = `${annee}-${String(moisIndex + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const j = map.get(dateIso);
      cellules.push({
        jour: d,
        dateIso,
        statut: j?.statut ?? null,
        reservationId: j?.identifiantReservation ?? null,
        motif: j?.motif ?? null,
      });
    }
    return cellules;
  });

  ngOnInit(): void {
    const username = this.auth.getUsername();
    if (!username) return;
    this.hebergementService.parProprietaire(username).subscribe({
      next: (data) => this.maisons.set(data),
      error: (err) => this.error.set(extractErrorMessage(err)),
    });
  }

  onMaisonChange(): void {
    this.chambreId = null;
    this.jours.set([]);
    if (!this.maisonId) {
      this.chambres.set([]);
      return;
    }
    const maison = this.maisons().find((m) => m.id === this.maisonId);
    this.chambres.set(maison?.chambres ?? []);
  }

  moisPrecedent(): void {
    this.moisCourant.update((m) => new Date(m.getFullYear(), m.getMonth() - 1, 1));
    this.chargerCalendrier();
  }

  moisSuivant(): void {
    this.moisCourant.update((m) => new Date(m.getFullYear(), m.getMonth() + 1, 1));
    this.chargerCalendrier();
  }

  chargerCalendrier(): void {
    if (!this.chambreId) return;
    this.loading.set(true);
    this.error.set('');
    const mois = this.moisCourant();
    const debut = this.iso(mois);
    const fin = this.iso(new Date(mois.getFullYear(), mois.getMonth() + 1, 1));
    this.reservationService.calendrierChambre(this.chambreId, debut, fin).subscribe({
      next: (data) => {
        this.jours.set(data);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(extractErrorMessage(err));
        this.loading.set(false);
      },
    });
  }

  tooltip(c: JourCalendrier): string {
    if (!c.dateIso) return '';
    if (c.statut === 'RESERVE') return `${c.dateIso} — Réservé (réservation #${c.reservationId})`;
    if (c.statut === 'BLOQUE') return `${c.dateIso} — Bloqué${c.motif ? ' : ' + c.motif : ''}`;
    return `${c.dateIso} — Libre`;
  }

  private iso(d: Date): string {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
}
