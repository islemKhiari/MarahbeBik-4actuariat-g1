import { Component, DestroyRef, inject, OnInit } from '@angular/core';
import { erreurPlaces, expiree } from '../../../shared/utilities/formulaire-prestation';
import { ControlePrestationDirective } from '../../../shared/components/prestation-card/controle-prestation.directive';
import { toSignal } from '@angular/core/rxjs-interop';
import { interval, map } from 'rxjs';
import { GroupePrestationComponent } from '../../../shared/components/prestation-card/groupe-prestation.component';
import { erreurGroupe, plafond } from '../../../shared/utilities/groupe-prestation';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, forkJoin, of, Subscription, timeout } from 'rxjs';
import { IconePrestationComponent } from '../../../shared/components/prestation-card/icone-prestation.component';
import { PhotoPrestationComponent } from '../../../shared/components/prestation-card/photo-prestation.component';
import { exporterAgenda } from '../../../shared/utilities/agenda-prestations';
import { AuthService } from '../../../core/auth/auth.service';
import { PrestationService } from '../../../core/services/prestation.service';
import { HebergementService } from '../../../core/services/hebergement.service';
import { ConditionsPrestationComponent } from '../../../shared/components/prestation-card/conditions-prestation.component';
import { prochain } from '../../../shared/utilities/prestations';
import { MaisonResponse } from '../../../shared/models/hebergement.model';
import { ChoixSejour, Creneau, getCategorieMeta, PrestationDTO, ReservationPrestationDTO } from '../../../shared/models/prestation.model';
import { choixInitial, duree, horairesConnus, messagePrestation, montant, statutSejour } from '../../../shared/utilities/prestations';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';

@Component({
  selector: 'app-prestation-detail',
  standalone: true,
  imports: [ConditionsPrestationComponent, ControlePrestationDirective, GroupePrestationComponent, CommonModule, FormsModule, RouterLink, EmptyStateComponent, PhotoPrestationComponent, IconePrestationComponent],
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
  readonly erreurPlaces = erreurPlaces;
  private readonly maintenant = toSignal(interval(15000).pipe(map(() => Date.now())), { initialValue: Date.now() });
  cloturee(limite:string) { return expiree(limite,this.maintenant()); }
  readonly duree = duree;
  readonly exporter = exporterAgenda;
  private requete?: Subscription;
  private recherche?: Subscription;
  photo = 0;
  dateVoulue = '';
  groupe = 1;
  erreurMaison = false;
  get retour() {
    return {date: this.dateVoulue || null, places: this.groupe > 1 ? this.groupe : null};
  }
  readonly horairesConnus = horairesConnus;
  readonly statut = statutSejour;
  readonly meta = getCategorieMeta;
  readonly etapes = ['Activité', 'Séjour', 'Horaire et places', 'Confirmation'];
  p?: PrestationDTO;
  maisons: Record<number, MaisonResponse> = {};
  sejours: ChoixSejour[] = [];
  selection?: ChoixSejour;
  readonly prochain = prochain;
  heure?: Creneau;
  jour = '';
  places = 1;
  participants: string[] = [];
  invites: string[] = [];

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
    this.requete?.unsubscribe();
    this.recherche?.unsubscribe();
    this.photo = 0;
    this.erreurMaison = false;
    this.chargement = true;
    this.erreur = '';
    this.besoinConnexion = false;
    this.heure = undefined;
    this.p = this.confirmation = this.devis = undefined;
    this.souhaite = Number(this.route.snapshot.queryParamMap.get('sejour'));
    this.dateVoulue = this.route.snapshot.queryParamMap.get('date') || '';
    const groupe = Number(this.route.snapshot.queryParamMap.get('places'));
    this.groupe = Number.isSafeInteger(groupe) && groupe > 0 ? groupe : 1;
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.requete = forkJoin({
      offre: this.api.trouverPrestation(id).pipe(timeout(15000)),
      maisons: this.hebergements.listerMaisons().pipe(timeout(10000), catchError(() => of(null)))
    })
      .pipe(takeUntilDestroyed(this.destroy)).subscribe({
        next: ({ offre, maisons }) => {
          if (id !== Number(this.route.snapshot.paramMap.get('id'))) return;
          this.p = offre;
          this.maisons = Object.fromEntries((maisons ?? []).map(m => [m.id, m]));
          this.erreurMaison = !this.maisons[offre.hebergementId];
          this.chargement = false;
          if (!this.erreurMaison && this.auth.isVoyageur() && offre.active && horairesConnus(offre)) this.chargerSejours();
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
    this.recherche?.unsubscribe();
    this.recherche = this.api.sejours(id).pipe(timeout(15000), takeUntilDestroyed(this.destroy)).subscribe({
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
  get horaires() { return this.selection?.creneaux.filter(c => !c.motif && c.placesRestantes > 0) ?? []; }
  get jours() { return [...new Set(this.horaires.map(c => c.date.slice(0, 10)))]; }
  get heures() { return this.selection?.creneaux.filter(c => c.date.startsWith(this.jour)) ?? []; }
  get maximum() { return this.selection ? plafond(this.selection, this.heure?.placesRestantes ?? 0) : 0; }
  get valide() {
    return this.heure && Number.isInteger(this.places) && this.places > 0 && this.participants.length <= this.places && this.places <= this.maximum && !!this.selection && !erreurGroupe(this.selection,this.places,this.invites,this.participants.length);
  }

  choisir(s?: ChoixSejour) {
    this.selection = s;
    this.devis = undefined;
    this.erreurEnvoi = '';
    this.places = this.groupe;
    this.participants = [];
    this.invites = [];
    const ideal = this.horaires.find(c => c.placesRestantes >= this.groupe &&
      (!this.dateVoulue || c.date.startsWith(this.dateVoulue)));
    const jour = ideal?.date.slice(0,10) ?? this.jours[0] ?? '';
    const cible=this.route.snapshot.queryParamMap.get('horaire');
    const choisi=this.horaires.find(c=>c.date===cible && c.placesRestantes>=this.groupe);
    this.choisirJour(choisi?.date.slice(0,10) || jour);
    if(cible) this.heure=choisi;
    else if (this.dateVoulue && !ideal) this.heure = undefined;
  }

  choisirJour(jour: string) {
    this.jour = jour;
    this.heure = this.heures.find(c => !c.motif && c.placesRestantes >= this.places)
      ?? this.heures.find(c => !c.motif && c.placesRestantes > 0);
    this.erreurEnvoi = '';
  }

  envoyer(confirmer = false) {
    if (this.envoi || !this.p || !this.selection || !this.heure || !this.valide || (confirmer && !this.devis)) return;
    const demande = {
      prestationId: this.p.id, reservationSejourId: this.selection.id,
      creneau: this.heure.date, nombrePlaces: this.places, participants: this.participants, invites: this.invites, prixUnitaire: this.devis?.prixUnitaire
    };
    this.envoi = true;
    this.erreurEnvoi = '';
    const requete = confirmer ? this.api.reserverPrestation(demande) : this.api.devis(demande);
    requete.pipe(timeout(25000), takeUntilDestroyed(this.destroy)).subscribe({
      next: resultat => {
        this.envoi = false;
        if (this.p?.id !== demande.prestationId) return;
        if (confirmer) this.confirmation = resultat;
        else this.devis = resultat;
        setTimeout(() => document.getElementById('bilan')?.focus());
      },
      error: e => {
        this.envoi = false;
        this.erreurEnvoi = confirmer && (!e.status || e.status >= 500)
          ? 'Nous n’avons pas pu vérifier la confirmation. Consultez Mes prestations avant de réessayer.'
          : messagePrestation(e);
        if (e.status === 409) this.devis = undefined;
      },
    });
  }
}
