import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { IconDirective } from '@coreui/icons-angular';
import { AvisService } from '../../../../core/services/avis.service';
import { HebergementService } from '../../../../core/services/hebergement.service';
import { NotificationService } from '../../../../core/services/notification.service';
import {
  AvisResponseDTO,
  ReservationEligibleDTO,
  SignalementResponseDTO,
  StatutAvis,
  StatutSignalement,
} from '../../../../shared/models/avis.model';
import { MaisonResponse } from '../../../../shared/models/hebergement.model';
import {
  STATUT_AVIS_OPTIONS,
  STATUT_SIGNALEMENT_OPTIONS,
  formatDateFr,
} from '../../../../core/config/backoffice.config';
import { extractErrorMessage } from '../../../../shared/utilities/format.utils';
import { BoPageHeaderComponent } from '../../shared/bo-page-header.component';
import { BoKpiCardComponent } from '../../shared/kpi-card.component';
import { BoConfirmModalComponent } from '../../shared/confirm-modal.component';
import { StatusBadgeComponent } from '../../../../shared/components/status-badge/status-badge.component';
import { StarRatingComponent } from '../../../../shared/components/star-rating/star-rating.component';
import { EmptyStateComponent } from '../../../../shared/components/empty-state/empty-state.component';

type TabMode = 'avis' | 'signalements' | 'eligibles';

@Component({
  selector: 'app-admin-avis',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    IconDirective,
    BoPageHeaderComponent,
    BoKpiCardComponent,
    BoConfirmModalComponent,
    StatusBadgeComponent,
    StarRatingComponent,
    EmptyStateComponent,
  ],
  templateUrl: './admin-avis.component.html',
})
export class AdminAvisComponent implements OnInit {
  private readonly avisService = inject(AvisService);
  private readonly hebergementService = inject(HebergementService);
  private readonly notification = inject(NotificationService);

  readonly statutAvisOptions = STATUT_AVIS_OPTIONS;
  readonly statutSignalementOptions = STATUT_SIGNALEMENT_OPTIONS;
  readonly formatDate = formatDateFr;

  readonly activeTab = signal<TabMode>('avis');
  readonly loading = signal(true);
  readonly error = signal('');
  readonly busy = signal(false);

  readonly avisList = signal<AvisResponseDTO[]>([]);
  readonly signalements = signal<SignalementResponseDTO[]>([]);
  readonly eligibles = signal<ReservationEligibleDTO[]>([]);
  readonly maisonsMap = signal<Map<number, MaisonResponse>>(new Map());

  // Filtres Avis
  searchTerm = '';
  filterStatut = '';
  filterNote = '';
  filterSort: 'recent' | 'note_asc' | 'note_desc' = 'recent';
  page = 1;
  readonly pageSize = 8;

  // Filtres Signalements
  filterSignalementStatut = '';

  // Modale de confirmation
  confirmVisible = false;
  confirmTitle = '';
  confirmMessage = '';
  confirmLabel = 'Supprimer';
  private pendingAction: (() => void) | null = null;

  // KPIs calculés
  readonly totalAvis = computed(() => this.avisList().length);
  readonly moyenneGlobale = computed(() => {
    const list = this.avisList();
    if (!list.length) return '0,0';
    const sum = list.reduce((acc, a) => acc + (a.note || 0), 0);
    return (sum / list.length).toLocaleString('fr-FR', {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    });
  });
  readonly avisEnAttente = computed(
    () => this.avisList().filter((a) => a.statut === 'EN_ATTENTE').length
  );
  readonly avisMasquesOuRejetes = computed(
    () => this.avisList().filter((a) => a.statut === 'MASQUE' || a.statut === 'REJETE').length
  );
  readonly signalementsOuverts = computed(
    () => this.signalements().filter((s) => s.statut === 'EN_ATTENTE').length
  );

  ngOnInit(): void {
    this.charger();
  }

  charger(): void {
    this.loading.set(true);
    this.error.set('');

    forkJoin({
      avis: this.avisService.listerTousLesAvis(),
      signalements: this.avisService.listerSignalements().pipe(catchError(() => of([]))),
      eligibles: this.avisService.listerReservationsEligibles().pipe(catchError(() => of([]))),
      maisons: this.hebergementService.listerMaisons().pipe(catchError(() => of([]))),
    }).subscribe({
      next: ({ avis, signalements, eligibles, maisons }) => {
        this.avisList.set(avis);
        this.signalements.set(signalements);
        this.eligibles.set(eligibles);
        const map = new Map<number, MaisonResponse>();
        for (const m of maisons) map.set(m.id, m);
        this.maisonsMap.set(map);
        this.page = 1;
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(
          extractErrorMessage(err, 'Impossible de charger les avis depuis la Gateway.')
        );
        this.loading.set(false);
      },
    });
  }

  getMaisonNom(maisonId: number): string {
    return this.maisonsMap().get(maisonId)?.nom ?? `Hébergement #${maisonId}`;
  }

  signalementCountForAvis(avisId: number): number {
    return this.signalements().filter((s) => s.avisId === avisId).length;
  }

  get filteredAvis(): AvisResponseDTO[] {
    const q = this.searchTerm.trim().toLowerCase();
    const list = this.avisList().filter((a) => {
      if (this.filterStatut && a.statut !== this.filterStatut) return false;
      if (this.filterNote && String(a.note) !== this.filterNote) return false;
      if (q) {
        const maisonNom = this.getMaisonNom(a.maisonId).toLowerCase();
        const hay = `${a.id} ${a.voyageurId} ${a.proprietaireId} ${a.commentaire ?? ''} ${maisonNom}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (this.filterSort === 'note_asc') return a.note - b.note;
      if (this.filterSort === 'note_desc') return b.note - a.note;
      return new Date(b.dateCreation).getTime() - new Date(a.dateCreation).getTime();
    });
  }

  get totalPages(): number {
    return Math.max(1, Math.ceil(this.filteredAvis.length / this.pageSize));
  }

  get pagedAvis(): AvisResponseDTO[] {
    const start = (this.page - 1) * this.pageSize;
    return this.filteredAvis.slice(start, start + this.pageSize);
  }

  get filteredSignalements(): SignalementResponseDTO[] {
    return this.signalements()
      .filter((s) => !this.filterSignalementStatut || s.statut === this.filterSignalementStatut)
      .sort(
        (a, b) =>
          new Date(b.dateSignalement).getTime() - new Date(a.dateSignalement).getTime()
      );
  }

  resetFilters(): void {
    this.searchTerm = '';
    this.filterStatut = '';
    this.filterNote = '';
    this.filterSort = 'recent';
    this.page = 1;
  }

  changerStatut(avis: AvisResponseDTO, statut: StatutAvis): void {
    if (this.busy() || avis.statut === statut) return;
    this.busy.set(true);
    this.avisService.changerStatutAvis(avis.id, statut).subscribe({
      next: (updated) => {
        this.avisList.update((list) =>
          list.map((item) => (item.id === updated.id ? updated : item))
        );
        this.notification.success(`Statut de l'avis #${avis.id} mis à jour.`);
        this.busy.set(false);
      },
      error: (err) => {
        this.notification.error(extractErrorMessage(err));
        this.busy.set(false);
      },
    });
  }

  traiterSignalement(sig: SignalementResponseDTO, statut: StatutSignalement): void {
    if (this.busy()) return;
    this.busy.set(true);
    this.avisService.traiterSignalement(sig.id, statut).subscribe({
      next: (updated) => {
        this.signalements.update((list) =>
          list.map((item) => (item.id === updated.id ? updated : item))
        );
        if (statut === 'TRAITE') {
          this.avisList.update((list) =>
            list.map((a) => (a.id === sig.avisId ? { ...a, statut: 'MASQUE' } : a))
          );
          this.notification.success(`Signalement #${sig.id} traité — avis #${sig.avisId} masqué.`);
        } else {
          this.notification.success(`Signalement #${sig.id} marqué comme rejeté.`);
        }
        this.busy.set(false);
      },
      error: (err) => {
        this.notification.error(extractErrorMessage(err));
        this.busy.set(false);
      },
    });
  }

  demanderSuppressionAvis(avis: AvisResponseDTO): void {
    this.confirmTitle = `Supprimer l'avis #${avis.id}`;
    this.confirmMessage = `Cette action supprimera définitivement l'avis de « ${avis.voyageurId} » ainsi que ses signalements associés.`;
    this.confirmLabel = 'Supprimer définitivement';
    this.pendingAction = () => {
      this.busy.set(true);
      this.avisService.supprimerAvis(avis.id).subscribe({
        next: () => {
          this.avisList.update((list) => list.filter((a) => a.id !== avis.id));
          this.signalements.update((list) => list.filter((s) => s.avisId !== avis.id));
          this.notification.success(`Avis #${avis.id} supprimé.`);
          this.fermerConfirm();
        },
        error: (err) => {
          this.notification.error(extractErrorMessage(err));
          this.fermerConfirm();
        },
      });
    };
    this.confirmVisible = true;
  }

  demanderSuppressionSignalement(sig: SignalementResponseDTO): void {
    this.confirmTitle = `Supprimer le signalement #${sig.id}`;
    this.confirmMessage = `Voulez-vous vraiment supprimer ce signalement concernant l'avis #${sig.avisId} ?`;
    this.confirmLabel = 'Supprimer';
    this.pendingAction = () => {
      this.busy.set(true);
      this.avisService.supprimerSignalement(sig.id).subscribe({
        next: () => {
          this.signalements.update((list) => list.filter((s) => s.id !== sig.id));
          this.notification.success(`Signalement #${sig.id} supprimé.`);
          this.fermerConfirm();
        },
        error: (err) => {
          this.notification.error(extractErrorMessage(err));
          this.fermerConfirm();
        },
      });
    };
    this.confirmVisible = true;
  }

  executerConfirm(): void {
    if (this.pendingAction) {
      this.pendingAction();
    }
  }

  fermerConfirm(): void {
    this.confirmVisible = false;
    this.pendingAction = null;
    this.busy.set(false);
  }
}

