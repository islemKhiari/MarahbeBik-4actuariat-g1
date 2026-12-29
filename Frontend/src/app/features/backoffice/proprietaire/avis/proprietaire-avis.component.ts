import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { IconDirective } from '@coreui/icons-angular';
import { AuthService } from '../../../../core/auth/auth.service';
import { AvisService } from '../../../../core/services/avis.service';
import { HebergementService } from '../../../../core/services/hebergement.service';
import { NotificationService } from '../../../../core/services/notification.service';
import {
  AvisResponseDTO,
  AvisStatistiquesDTO,
  AvisTendanceDTO,
  PeriodeTendanceAvis,
} from '../../../../shared/models/avis.model';
import { MaisonResponse } from '../../../../shared/models/hebergement.model';
import { formatDateFr } from '../../../../core/config/backoffice.config';
import { extractErrorMessage } from '../../../../shared/utilities/format.utils';
import { BoPageHeaderComponent } from '../../shared/bo-page-header.component';
import { BoKpiCardComponent } from '../../shared/kpi-card.component';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { StarRatingComponent } from '../../../../shared/components/star-rating/star-rating.component';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';

@Component({
  selector: 'app-proprietaire-avis',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    IconDirective,
    BoPageHeaderComponent,
    BoKpiCardComponent,
    StatusBadgeComponent,
    StarRatingComponent,
    EmptyStateComponent,
  ],
  templateUrl: './proprietaire-avis.component.html',
  styles: [
    `
      .avis-stats-card { overflow: hidden; }
      .avis-stats-head {
        display: flex;
        align-items: flex-end;
        justify-content: space-between;
        gap: 20px;
        flex-wrap: wrap;
      }
      .avis-stats-head h2, .avis-stats-section h3 { margin: 0; color: var(--mb-primary-dark); }
      .avis-stats-head h2 { font-size: 18px; font-weight: 700; }
      .avis-stats-filters { display: flex; gap: 12px; flex-wrap: wrap; }
      .avis-stats-filters label { display: grid; gap: 5px; min-width: 170px; }
      .avis-stats-filters label span { color: var(--mb-text-muted); font-size: 12px; font-weight: 600; }
      .avis-stats-content { padding: 18px 22px 22px; }
      .avis-stats-summary { display: flex; gap: 14px; margin-bottom: 24px; }
      .avis-stats-metric {
        display: grid; gap: 4px; min-width: 150px; padding: 14px 16px;
        border: 1px solid var(--mb-border); border-radius: 12px; background: #f8fbfd;
      }
      .avis-stats-metric span { color: var(--mb-text-muted); font-size: 12px; font-weight: 600; }
      .avis-stats-metric strong { color: var(--mb-primary-dark); font-size: 23px; }
      .avis-stats-metric small { color: var(--mb-text-muted); font-size: 13px; }
      .avis-stats-grid { display: grid; grid-template-columns: minmax(220px, 0.8fr) minmax(320px, 1.2fr); gap: 28px; }
      .avis-stats-section h3 { margin-bottom: 14px; font-size: 14px; font-weight: 700; }
      .avis-rating-row { display: grid; grid-template-columns: 38px 1fr 28px; align-items: center; gap: 10px; margin: 9px 0; font-size: 13px; }
      .avis-rating-row > span { color: var(--mb-text-muted); }
      .avis-rating-row > strong { text-align: right; color: var(--mb-primary-dark); }
      .avis-rating-track { height: 9px; overflow: hidden; border-radius: 20px; background: #e8eef2; }
      .avis-rating-fill { height: 100%; border-radius: inherit; background: var(--mb-accent, #f4a261); transition: width 0.25s ease; }
      .avis-trend-chart { display: flex; align-items: flex-end; gap: 3px; height: 144px; padding: 8px 0 0; border-bottom: 1px solid var(--mb-border); }
      .avis-trend-column { display: flex; flex: 1; align-items: flex-end; height: 100%; min-width: 2px; }
      .avis-trend-bar { width: 100%; min-height: 3px; border-radius: 3px 3px 0 0; background: var(--mb-primary, #0e6ba8); opacity: 0.82; }
      .avis-trend-column:hover .avis-trend-bar { opacity: 1; }
      .avis-trend-axis { display: flex; justify-content: space-between; margin-top: 7px; color: var(--mb-text-muted); font-size: 11px; }
      @media (max-width: 760px) {
        .avis-stats-grid { grid-template-columns: 1fr; }
        .avis-stats-content { padding: 16px; }
        .avis-stats-filters { width: 100%; }
        .avis-stats-filters label { flex: 1; }
      }
    `,
  ],
})
export class ProprietaireAvisComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly avisService = inject(AvisService);
  private readonly hebergementService = inject(HebergementService);
  private readonly notification = inject(NotificationService);

  readonly formatDate = formatDateFr;

  readonly loading = signal(true);
  readonly error = signal('');
  readonly busy = signal(false);

  readonly avisList = signal<AvisResponseDTO[]>([]);
  readonly maisonsMap = signal<Map<number, MaisonResponse>>(new Map());
  readonly selectedMaisonId = signal<number | null>(null);
  readonly selectedPeriode = signal<PeriodeTendanceAvis>('30j');
  readonly statistiques = signal<AvisStatistiquesDTO | null>(null);
  readonly tendances = signal<AvisTendanceDTO[]>([]);
  readonly statsLoading = signal(false);
  readonly statsError = signal('');

  filterNote = '';
  filterReponse: '' | 'sans' | 'repondu' = '';
  searchTerm = '';

  replyingAvisId: number | null = null;
  replyDraft = '';
  replyError = '';

  readonly totalAvis = computed(() => this.avisList().length);
  readonly avisSansReponse = computed(
    () => this.avisList().filter((a) => !a.reponseContenu).length
  );
  readonly moyenneNotes = computed(() => {
    const list = this.avisList();
    if (!list.length) return '0,0';
    const sum = list.reduce((acc, a) => acc + (a.note || 0), 0);
    return (sum / list.length).toLocaleString('fr-FR', {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    });
  });

  ngOnInit(): void {
    this.charger();
  }

  charger(): void {
    const username = this.auth.getUsername();
    if (!username) {
      this.error.set("Identifiant utilisateur introuvable dans le jeton Keycloak.");
      this.loading.set(false);
      return;
    }

    this.loading.set(true);
    this.error.set('');

    forkJoin({
      avis: this.avisService.listerAvisParProprietaire(username),
      maisons: this.hebergementService.parProprietaire(username).pipe(catchError(() => of([]))),
    }).subscribe({
      next: ({ avis, maisons }) => {
        this.avisList.set(avis);
        const map = new Map<number, MaisonResponse>();
        for (const m of maisons) map.set(m.id, m);
        this.maisonsMap.set(map);
        const selectedId = this.selectedMaisonId();
        if (selectedId === null || !map.has(selectedId)) {
          this.selectedMaisonId.set(maisons[0]?.id ?? null);
        }
        this.loading.set(false);
        this.chargerStatistiques();
      },
      error: (err) => {
        this.error.set(
          extractErrorMessage(err, 'Impossible de charger les avis de vos hébergements.')
        );
        this.loading.set(false);
      },
    });
  }

  selectionnerMaison(value: string | number): void {
    const maisonId = Number(value);
    this.selectedMaisonId.set(Number.isFinite(maisonId) ? maisonId : null);
    this.chargerStatistiques();
  }

  selectionnerPeriode(value: PeriodeTendanceAvis): void {
    this.selectedPeriode.set(value);
    this.chargerStatistiques();
  }

  chargerStatistiques(): void {
    const maisonId = this.selectedMaisonId();
    if (maisonId === null) {
      this.statistiques.set(null);
      this.tendances.set([]);
      this.statsError.set('');
      return;
    }

    this.statsLoading.set(true);
    this.statsError.set('');
    forkJoin({
      statistiques: this.avisService.getStatistiques(maisonId),
      tendances: this.avisService.getTendances(this.selectedPeriode(), maisonId),
    }).subscribe({
      next: ({ statistiques, tendances }) => {
        this.statistiques.set(statistiques);
        this.tendances.set(tendances);
        this.statsLoading.set(false);
      },
      error: (err) => {
        this.statistiques.set(null);
        this.tendances.set([]);
        this.statsError.set(
          extractErrorMessage(err, 'Impossible de charger les statistiques des avis.')
        );
        this.statsLoading.set(false);
      },
    });
  }

  nombreParNote(note: number): number {
    return this.statistiques()?.repartitionNotes[String(note)] ?? 0;
  }

  largeurBarreNote(note: number): string {
    const max = Math.max(1, ...[1, 2, 3, 4, 5].map((n) => this.nombreParNote(n)));
    return `${(this.nombreParNote(note) / max) * 100}%`;
  }

  hauteurBarreTendance(tendance: AvisTendanceDTO): string {
    const max = Math.max(1, ...this.tendances().map((item) => item.nombreAvis));
    return `${Math.max(3, (tendance.nombreAvis / max) * 100)}%`;
  }

  formatMoyenne(value: number): string {
    return value.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  }

  getMaisonNom(maisonId: number): string {
    return this.maisonsMap().get(maisonId)?.nom ?? `Hébergement #${maisonId}`;
  }

  get filteredAvis(): AvisResponseDTO[] {
    const q = this.searchTerm.trim().toLowerCase();
    return this.avisList()
      .filter((a) => {
        if (this.filterNote && String(a.note) !== this.filterNote) return false;
        if (this.filterReponse === 'sans' && a.reponseContenu) return false;
        if (this.filterReponse === 'repondu' && !a.reponseContenu) return false;
        if (q) {
          const hay = `${a.voyageurId} ${a.commentaire ?? ''} ${this.getMaisonNom(a.maisonId)}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort(
        (a, b) => new Date(b.dateCreation).getTime() - new Date(a.dateCreation).getTime()
      );
  }

  ouvrirReponse(avis: AvisResponseDTO): void {
    this.replyingAvisId = avis.id;
    this.replyDraft = '';
    this.replyError = '';
  }

  annulerReponse(): void {
    this.replyingAvisId = null;
    this.replyDraft = '';
    this.replyError = '';
  }

  envoyerReponse(avis: AvisResponseDTO): void {
    const contenu = this.replyDraft.trim();
    if (!contenu) {
      this.replyError = 'Veuillez rédiger votre réponse avant de la publier.';
      return;
    }

    const proprietaireId = this.auth.getUsername();
    this.busy.set(true);
    this.replyError = '';

    this.avisService
      .repondreAvis(avis.id, { proprietaireId, reponseContenu: contenu })
      .subscribe({
        next: (updated) => {
          this.avisList.update((list) =>
            list.map((item) => (item.id === updated.id ? updated : item))
          );
          this.notification.success('Votre réponse a été publiée.');
          this.annulerReponse();
          this.busy.set(false);
        },
        error: (err) => {
          this.replyError =
            err?.status === 409
              ? 'Une réponse a déjà été publiée pour cet avis.'
              : extractErrorMessage(err);
          this.busy.set(false);
        },
      });
  }
}

