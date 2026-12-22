import { CommonModule } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Observable } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { NotificationService } from '../../core/services/notification.service';
import { PrestationService } from '../../core/services/prestation.service';
import { HebergementService } from '../../core/services/hebergement.service';
import { MaisonResponse } from '../../shared/models/hebergement.model';
import { CATEGORIES_PRESTATION, FormulaireOffre, OffreHote, PrestationDTO } from '../../shared/models/prestation.model';
import { messagePrestation, montant } from '../../shared/utilities/prestations';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';

@Component({
  standalone: true,
  imports: [CommonModule, FormsModule, EmptyStateComponent, StatusBadgeComponent],
  templateUrl: './prestations-hote.component.html',
  styleUrls: ['../../shared/prestations.scss'],
  styles: [`
    .stats, .champs { display: grid; grid-template-columns: repeat(auto-fit,minmax(min(210px,100%),1fr)); gap: 14px; }
    .stats strong { color: var(--mb-primary-dark); font-size: 25px; }
    .stats .panel { gap: 8px; }
    .horaire { display: grid; grid-template-columns: 1fr auto; gap: 10px; align-items: end; }
    .participant { padding-top: 14px; margin-top: 14px; border-top: 1px solid var(--mb-border); }
    .ouvert { color: var(--mb-success); }
    .suspendu { color: var(--mb-accent-dark); }
    form { scroll-margin-top: 90px; }
  `]
})
export class PrestationsHoteComponent implements OnInit {
  private api = inject(PrestationService);
  private hebergements = inject(HebergementService);
  private auth = inject(AuthService);
  private notification = inject(NotificationService);
  readonly categories = CATEGORIES_PRESTATION;
  readonly prix = montant;
  maisons: MaisonResponse[] = [];
  maison = 0;
  offres: OffreHote[] = [];
  chargement = false;
  envoi = false;
  erreur = '';
  erreurAction = '';
  formulaire?: FormulaireOffre;
  edition?: number;
  supprimer?: number;
  maisonFixe = false;

  ngOnInit() { this.chargerMaisons(); }

  chargerMaisons() {
    this.erreur = '';
    this.chargement = true;
    this.hebergements.parProprietaire(this.auth.getUsername()).subscribe({
      next: maisons => {
        this.maisons = maisons;
        this.maison = maisons[0]?.id ?? 0;
        if (this.maison) this.charger();
        else this.chargement = false;
      },
      error: e => this.echec(e)
    });
  }

  charger() {
    this.erreur = this.erreurAction = '';
    this.chargement = true;
    this.formulaire = undefined;
    this.supprimer = undefined;
    this.api.tableauHote(this.maison).subscribe({
      next: offres => { this.offres = offres; this.chargement = false; },
      error: e => this.echec(e)
    });
  }

  private echec(e: any) {
    this.chargement = false;
    this.erreur = messagePrestation(e);
  }

  get stats() {
    const reservations = this.offres.flatMap(o => o.reservations);
    const confirmees = reservations.filter(r => r.statut === 'CONFIRMEE');
    const venir = confirmees.filter(r => !r.terminee);
    return {
      nombre: venir.length,
      participants: venir.reduce((n,r) => n + r.nombrePlaces, 0),
      annulations: reservations.length - confirmees.length,
      total: venir.reduce((n,r) => n + (r.prixTotal ?? 0), 0),
      incomplet: venir.some(r => r.prixTotal == null)
    };
  }

  ouvrir(offre?: OffreHote) {
    this.erreurAction = '';
    this.supprimer = undefined;
    const p = offre?.prestation;
    this.edition = p?.id;
    this.maisonFixe = !!offre?.reservations.length;
    this.formulaire = {
      titre: p?.titre ?? '', description: p?.description ?? '', hebergementId: p?.hebergementId ?? this.maison,
      categorie: p?.categorie ?? 'CULTURE', capaciteMax: p?.capaciteMax ?? 1, prix: p?.prix ?? 0,
      active: p?.active ?? true, date: p?.date ?? '', autresHoraires: [...(p?.autresHoraires ?? [])]
    };
    setTimeout(() => document.getElementById('titre-offre')?.focus());
  }

  executer(action: Observable<unknown>, message: string, destination = this.maison) {
    if (this.envoi) return;
    this.envoi = true;
    this.erreurAction = '';
    action.subscribe({
      next: () => {
        this.maison = destination;
        this.notification.success(message);
        this.envoi = false;
        this.charger();
      },
      error: e => {
        this.envoi = false;
        this.erreurAction = messagePrestation(e);
        this.notification.error(this.erreurAction);
      }
    });
  }

  enregistrer(f: FormulaireOffre) {
    const dates = [f.date, ...f.autresHoraires].map(d => d.slice(0, 16));
    if (!f.titre.trim() || !Number.isInteger(f.capaciteMax) || !Number.isFinite(f.prix)
        || Math.abs(f.prix * 100 - Math.round(f.prix * 100)) > 0.000001) {
      this.erreurAction = 'Vérifiez le titre, la capacité et le prix (deux décimales maximum).';
      return;
    }
    if (new Set(dates).size !== dates.length) {
      this.erreurAction = 'Chaque horaire doit être différent.';
      return;
    }
    this.executer(this.api.enregistrer(f, this.edition), 'Prestation enregistrée.', f.hebergementId);
  }

  basculer(p: PrestationDTO) {
    this.executer(this.api.activer(p.id, !p.active), p.active ? 'Réservations suspendues.' : 'Réservations ouvertes.');
  }

  retirer(id: number) {
    this.executer(this.api.supprimer(id), 'Prestation supprimée.');
  }
}
