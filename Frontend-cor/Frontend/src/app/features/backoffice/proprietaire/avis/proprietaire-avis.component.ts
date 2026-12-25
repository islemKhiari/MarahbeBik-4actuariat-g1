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
import { AvisResponseDTO } from '../../../../shared/models/avis.model';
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
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(
          extractErrorMessage(err, 'Impossible de charger les avis de vos hébergements.')
        );
        this.loading.set(false);
      },
    });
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

