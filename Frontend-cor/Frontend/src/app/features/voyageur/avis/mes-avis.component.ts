import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { AvisService } from '../../../core/services/avis.service';
import { ReservationService } from '../../../core/services/reservation.service';
import { HebergementService } from '../../../core/services/hebergement.service';
import { AuthService } from '../../../core/auth/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { AvisResponseDTO } from '../../../shared/models/avis.model';
import { ReservationResponse } from '../../../shared/models/reservation.model';
import { MaisonResponse } from '../../../shared/models/hebergement.model';
import { extractErrorMessage } from '../../../shared/utilities/format.utils';
import { StarRatingComponent } from '../../../shared/components/star-rating/star-rating.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';

@Component({
  selector: 'app-mes-avis',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterLink,
    StarRatingComponent,
    StatusBadgeComponent,
    EmptyStateComponent,
  ],
  template: `
    <div class="page-wrap mb-fade-up">
      <header class="head">
        <div>
          <span class="eyebrow">Avis & Évaluations</span>
          <h1>Mes avis</h1>
          <p>Évaluez vos séjours terminés et mettez à jour vos commentaires publiés.</p>
        </div>
      </header>

      <div *ngIf="loading" class="mb-skeleton" style="height: 220px"></div>

      <!-- Séjours éligibles à un nouvel avis -->
      <section class="block mb-card" *ngIf="!loading && eligibleSejours.length">
        <h2>Séjours en attente de votre avis</h2>
        <div class="eligible-list">
          <div class="eligible-item" *ngFor="let s of eligibleSejours">
            <div>
              <strong>{{ getMaisonName(s.identifiantHebergement) }}</strong>
              <span class="sub">Séjour terminé le {{ s.dateDepart | date: 'dd MMM yyyy' }}</span>
            </div>
            <button type="button" class="mb-btn-primary" (click)="openAddForm(s)">
              Ajouter un avis
            </button>
          </div>
        </div>
      </section>

      <!-- Formulaire Ajout / Modification -->
      <section class="form-card mb-card" *ngIf="activeFormSejour || editingAvis">
        <h2>
          {{
            editingAvis
              ? 'Modifier mon avis #' + editingAvis.id
              : 'Laisser un avis pour ' + getMaisonName(activeFormSejour!.identifiantHebergement)
          }}
        </h2>

        <div class="field">
          <label>Votre note</label>
          <app-star-rating [(value)]="formNote" [readonly]="false"></app-star-rating>
        </div>

        <div class="field">
          <label for="avis-comment">Commentaire</label>
          <textarea
            id="avis-comment"
            rows="4"
            [(ngModel)]="formCommentaire"
            placeholder="Partagez votre expérience (accueil, propreté, cadre…)"
          ></textarea>
        </div>

        <div class="actions">
          <button type="button" class="mb-btn-outline" (click)="closeForm()">Annuler</button>
          <button
            type="button"
            class="mb-btn-primary"
            [disabled]="submitting"
            (click)="submitForm()"
          >
            {{ submitting ? 'Enregistrement…' : 'Publier' }}
          </button>
        </div>
      </section>

      <!-- Liste de mes avis -->
      <section>
        <h2 class="sub-title">Avis déjà publiés ({{ avisList.length }})</h2>

        <app-empty-state
          *ngIf="!loading && !avisList.length"
          icon="rate_review"
          title="Aucun avis publié"
          message="Une fois un séjour marqué comme terminé par l’hôte, il apparaîtra ici pour que vous puissiez le noter."
        ></app-empty-state>

        <div class="list" *ngIf="!loading && avisList.length">
          <article class="avis-card mb-card" *ngFor="let a of avisList">
            <div class="avis-top">
              <div>
                <a [routerLink]="['/hebergements', a.maisonId]" class="maison-link">
                  {{ getMaisonName(a.maisonId) }}
                </a>
                <span class="date">{{ a.dateCreation | date: 'dd MMM yyyy' }}</span>
              </div>
              <div class="right">
                <app-status-badge [status]="a.statut"></app-status-badge>
                <app-star-rating [value]="a.note" [readonly]="true"></app-star-rating>
              </div>
            </div>

            <p class="comment">{{ a.commentaire || 'Aucun commentaire écrit.' }}</p>

            <div class="host-reply" *ngIf="a.reponseContenu">
              <strong>Réponse de l’hôte</strong>
              <p>{{ a.reponseContenu }}</p>
            </div>

            <div class="avis-actions">
              <button type="button" class="mb-btn-outline" (click)="openEditForm(a)">
                Modifier
              </button>
              <span class="delete-info">
                Seul un administrateur peut supprimer un avis.
              </span>
            </div>
          </article>
        </div>
      </section>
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
      }
      h1 {
        font-family: var(--mb-font-display);
        font-size: 30px;
        color: var(--mb-primary-dark);
        margin-top: 4px;
      }
      .head p { font-size: 14.5px; color: var(--mb-text-muted); margin-top: 4px; }
      .block,
      .form-card { padding: 22px 24px; }
      h2 {
        font-family: var(--mb-font-display);
        font-size: 20px;
        color: var(--mb-primary-dark);
        margin-bottom: 14px;
      }
      .sub-title { margin-bottom: 14px; }
      .eligible-list { display: flex; flex-direction: column; gap: 12px; }
      .eligible-item {
        display: flex;
        justify-content: space-between;
        align-items: center;
        flex-wrap: wrap;
        gap: 12px;
        padding: 12px 16px;
        background: var(--mb-sand);
        border-radius: 12px;
        .sub { display: block; font-size: 13px; color: var(--mb-text-muted); margin-top: 2px; }
      }
      .form-card {
        display: flex;
        flex-direction: column;
        gap: 14px;
        .field {
          display: flex;
          flex-direction: column;
          gap: 6px;
          label { font-size: 13.5px; font-weight: 700; }
          textarea {
            border: 1.5px solid var(--mb-border);
            border-radius: 10px;
            padding: 12px;
            font-family: inherit;
            font-size: 14px;
          }
        }
        .actions { display: flex; gap: 10px; justify-content: flex-end; }
      }
      .list { display: flex; flex-direction: column; gap: 16px; }
      .avis-card { padding: 20px 22px; display: flex; flex-direction: column; gap: 12px; }
      .avis-top {
        display: flex;
        justify-content: space-between;
        gap: 12px;
        flex-wrap: wrap;
        .maison-link {
          font-size: 17px;
          font-weight: 700;
          color: var(--mb-primary-dark);
          text-decoration: none;
          &:hover { text-decoration: underline; }
        }
        .date { display: block; font-size: 12.5px; color: var(--mb-text-muted); margin-top: 2px; }
        .right { display: flex; flex-direction: column; align-items: flex-end; gap: 6px; }
      }
      .comment { font-size: 14.5px; line-height: 1.6; color: var(--mb-text); }
      .host-reply {
        background: var(--mb-sand);
        border-left: 3px solid var(--mb-accent);
        padding: 10px 14px;
        border-radius: 6px;
        font-size: 13.5px;
        p { margin-top: 3px; color: var(--mb-text-muted); }
      }
      .avis-actions {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 14px;
        .delete-info { font-size: 12.5px; color: var(--mb-text-muted); font-style: italic; }
      }
    `,
  ],
})
export class MesAvisComponent implements OnInit {
  private avisService = inject(AvisService);
  private reservationService = inject(ReservationService);
  private hebergementService = inject(HebergementService);
  private auth = inject(AuthService);
  private notification = inject(NotificationService);

  avisList: AvisResponseDTO[] = [];
  eligibleSejours: ReservationResponse[] = [];
  maisonsMap: Record<number, MaisonResponse> = {};
  loading = true;

  activeFormSejour: ReservationResponse | null = null;
  editingAvis: AvisResponseDTO | null = null;
  formNote = 5;
  formCommentaire = '';
  submitting = false;

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    const username = this.auth.getUsername();
    this.loading = true;

    forkJoin({
      avis: this.avisService.listerAvisParVoyageur(username).pipe(catchError(() => of([]))),
      sejours: this.reservationService.listerReservations('TERMINEE').pipe(catchError(() => of([]))),
      maisons: this.hebergementService.listerMaisons().pipe(catchError(() => of([]))),
    }).subscribe(({ avis, sejours, maisons }) => {
      this.avisList = avis;
      this.maisonsMap = maisons.reduce<Record<number, MaisonResponse>>((acc, m) => {
        acc[m.id] = m;
        return acc;
      }, {});

      const reviewedIds = new Set(avis.map((a) => a.reservationId));
      const candidates = sejours.filter((s) => !reviewedIds.has(s.identifiant));

      if (!candidates.length) {
        this.eligibleSejours = [];
        this.loading = false;
        return;
      }

      const checks = candidates.map((s) =>
        this.avisService.verifierEligibiliteReservation(s.identifiant).pipe(catchError(() => of(false)))
      );
      forkJoin(checks).subscribe((results) => {
        this.eligibleSejours = candidates.filter((_, idx) => results[idx]);
        this.loading = false;
      });
    });
  }

  getMaisonName(id: number): string {
    return this.maisonsMap[id]?.nom ?? 'Maison d’hôtes';
  }

  openAddForm(sejour: ReservationResponse): void {
    this.editingAvis = null;
    this.activeFormSejour = sejour;
    this.formNote = 5;
    this.formCommentaire = '';
  }

  openEditForm(avis: AvisResponseDTO): void {
    this.activeFormSejour = null;
    this.editingAvis = avis;
    this.formNote = avis.note;
    this.formCommentaire = avis.commentaire ?? '';
  }

  closeForm(): void {
    this.activeFormSejour = null;
    this.editingAvis = null;
  }

  submitForm(): void {
    if (this.formNote < 1 || this.formNote > 5) {
      this.notification.warning('Veuillez choisir une note entre 1 et 5.');
      return;
    }

    this.submitting = true;
    const username = this.auth.getUsername();

    if (this.editingAvis) {
      this.avisService
        .modifierAvis(this.editingAvis.id, {
          voyageurId: username,
          note: this.formNote,
          commentaire: this.formCommentaire.trim(),
        })
        .subscribe({
          next: () => {
            this.submitting = false;
            this.closeForm();
            this.notification.success('Avis mis à jour.');
            this.load();
          },
          error: (err) => {
            this.submitting = false;
            this.notification.error(extractErrorMessage(err));
          },
        });
    } else if (this.activeFormSejour) {
      this.avisService
        .creerAvis({
          reservationId: this.activeFormSejour.identifiant,
          voyageurId: username,
          proprietaireId: this.activeFormSejour.identifiantHote,
          note: this.formNote,
          commentaire: this.formCommentaire.trim(),
        })
        .subscribe({
          next: () => {
            this.submitting = false;
            this.closeForm();
            this.notification.success('Merci ! Votre avis a été publié.');
            this.load();
          },
          error: (err) => {
            this.submitting = false;
            this.notification.error(extractErrorMessage(err));
          },
        });
    }
  }
}
