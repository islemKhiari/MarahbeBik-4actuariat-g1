import { Component, DestroyRef, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { forkJoin } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { PrestationService } from '../../../core/services/prestation.service';
import { HebergementService } from '../../../core/services/hebergement.service';
import { MaisonResponse } from '../../../shared/models/hebergement.model';
import { ChoixSejour, Creneau, getCategorieMeta, PrestationDTO, ReservationPrestationDTO } from '../../../shared/models/prestation.model';
import { choixInitial, horairesConnus, messagePrestation, montant, statutSejour } from '../../../shared/utilities/prestations';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';

@Component({
  selector: 'app-prestation-detail',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, EmptyStateComponent],
  templateUrl: './prestation-detail.component.html',
  styleUrls: ['../../../shared/prestations.scss', './prestation-detail.component.scss'],
})
export class PrestationDetailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private api = inject(PrestationService);
  private hebergements = inject(HebergementService);
  private destroy = inject(DestroyRef);
  readonly auth = inject(AuthService);
  readonly prix = montant;
  readonly horairesConnus = horairesConnus;
  readonly statut = statutSejour;
  readonly meta = getCategorieMeta;
  readonly etapes = ['Activité', 'Séjour', 'Horaire et places', 'Confirmation'];
  p?: PrestationDTO;
  maisons: Record<number, MaisonResponse> = {};
  sejours: ChoixSejour[] = [];
  selection?: ChoixSejour;
  heure?: Creneau;
  jour = '';
  places = 1;
  participants: string[] = [];

  cocher(nom: string, coche: boolean) {
    this.participants = coche ? [...this.participants, nom] : this.participants.filter(n => n !== nom);
  }
  devis?: ReservationPrestationDTO;
  confirmation?: ReservationPrestationDTO;
  chargement = true;
  chargementSejours = false;
  panneSejours = false;
  besoinConnexion = false;
  erreur = '';
  erreurEnvoi = '';
  envoi = false;
  souhaite = 0;

  ngOnInit() {
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroy)).subscribe(() => this.charger());
  }

  charger() {
    this.chargement = true;
    this.erreur = '';
    this.besoinConnexion = false;
    this.p = this.confirmation = this.devis = undefined;
    this.souhaite = Number(this.route.snapshot.queryParamMap.get('sejour'));
    const id = Number(this.route.snapshot.paramMap.get('id'));
    forkJoin({ offre: this.api.trouverPrestation(id), maisons: this.hebergements.listerMaisons() })
      .pipe(takeUntilDestroyed(this.destroy)).subscribe({
        next: ({ offre, maisons }) => {
          if (id !== Number(this.route.snapshot.paramMap.get('id'))) return;
          this.p = offre;
          this.maisons = Object.fromEntries(maisons.map(m => [m.id, m]));
          this.chargement = false;
          if (this.auth.isVoyageur() && offre.active && horairesConnus(offre)) this.chargerSejours();
        },
        error: e => {
          this.chargement = false;
          this.besoinConnexion = e.status === 401;
          this.erreur = messagePrestation(e);
        },
      });
  }

  chargerSejours() {
    if (!this.p) return;
    const id = this.p.id;
    this.chargementSejours = true;
    this.panneSejours = false;
    this.sejours = [];
    this.choisir();
    this.api.sejours(id).pipe(takeUntilDestroyed(this.destroy)).subscribe({
      next: data => {
        if (this.p?.id !== id) return;
        this.chargementSejours = false;
        this.sejours = [...data].sort((a,b) => Number(!!a.motif) - Number(!!b.motif) ||
          a.dateArrivee.localeCompare(b.dateArrivee));
        this.choisir(choixInitial(this.sejours, this.souhaite));
      },
      error: () => {
        this.chargementSejours = false;
        this.panneSejours = true;
      },
    });
  }

  get compatibles() { return this.sejours.filter(s => !s.motif); }
  get autres() { return this.sejours.filter(s => s.motif); }
  get horaires() { return this.selection?.creneaux.filter(c => !c.motif) ?? []; }
  get jours() { return [...new Set(this.horaires.map(c => c.date.slice(0, 10)))]; }
  get heures() { return this.selection?.creneaux.filter(c => c.date.startsWith(this.jour)) ?? []; }
  get valide() {
    return this.heure && Number.isInteger(this.places) && this.places > 0 && this.participants.length <= this.places && this.places <= this.heure.placesRestantes;
  }

  choisir(s?: ChoixSejour) {
    this.selection = s;
    this.devis = undefined;
    this.erreurEnvoi = '';
    this.places = 1;
    this.participants = [];
    this.choisirJour(this.jours[0] ?? '');
  }

  choisirJour(jour: string) {
    this.jour = jour;
    this.heure = this.heures.find(c => !c.motif);
    this.erreurEnvoi = '';
  }

  envoyer(confirmer = false) {
    if (this.envoi || !this.p || !this.selection || !this.heure || !this.valide || (confirmer && !this.devis)) return;
    const demande = {
      prestationId: this.p.id, reservationSejourId: this.selection.id,
      creneau: this.heure.date, nombrePlaces: this.places, participants: this.participants, prixUnitaire: this.devis?.prixUnitaire
    };
    this.envoi = true;
    this.erreurEnvoi = '';
    const requete = confirmer ? this.api.reserverPrestation(demande) : this.api.devis(demande);
    requete.pipe(takeUntilDestroyed(this.destroy)).subscribe({
      next: resultat => {
        this.envoi = false;
        if (confirmer) this.confirmation = resultat;
        else this.devis = resultat;
        setTimeout(() => document.getElementById('bilan')?.focus());
      },
      error: e => {
        this.envoi = false;
        this.erreurEnvoi = messagePrestation(e);
        if (e.status === 409) this.devis = undefined;
      },
    });
  }
}
