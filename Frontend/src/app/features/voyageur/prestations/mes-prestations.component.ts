import { erreurPlaces, expiree } from '../../../shared/utilities/formulaire-prestation';
import { ControlePrestationDirective } from '../../../shared/components/prestation-card/controle-prestation.directive';
import { toSignal } from '@angular/core/rxjs-interop';
import { interval, map } from 'rxjs';
import { GroupePrestationComponent } from '../../../shared/components/prestation-card/groupe-prestation.component';
import { erreurGroupe, plafond } from '../../../shared/utilities/groupe-prestation';
import { CommonModule } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { PrestationService } from '../../../core/services/prestation.service';
import { NotificationService } from '../../../core/services/notification.service';
import { Subscription, timeout } from 'rxjs';
import { exporterAgenda } from '../../../shared/utilities/agenda-prestations';
import { PhotoPrestationComponent } from '../../../shared/components/prestation-card/photo-prestation.component';
import { ChoixSejour, ReservationPrestationDTO, ReservationPrestationDetailResponse } from '../../../shared/models/prestation.model';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { duree, messagePrestation, montant, normaliser } from '../../../shared/utilities/prestations';

@Component({
  selector: 'app-mes-prestations',
  standalone: true,
  imports: [ControlePrestationDirective, GroupePrestationComponent, CommonModule, FormsModule, RouterLink, StatusBadgeComponent, EmptyStateComponent, PhotoPrestationComponent],
  templateUrl: './mes-prestations.component.html',
  styleUrls: ['../../../shared/prestations.scss'],
  styles: [`
    .panel { overflow-wrap: anywhere; }
    dialog.billet {padding:0;border:0;border-radius:22px;width:min(94vw,480px);max-height:92dvh;margin:auto;color:#16374c;background:white;box-shadow:0 24px 100px #08243855;overscroll-behavior:contain}
    .billet::backdrop {background:#062134a8;backdrop-filter:blur(4px)}
    .billet header {background:linear-gradient(115deg,#0b3857,#166982);display:flex;align-items:center;justify-content:space-between;padding:15px 22px;color:white;font-weight:700}
    .billet header button {border:1px solid #ffffff88;border-radius:50%;width:35px;height:35px;background:transparent;color:white;font-size:23px;cursor:pointer}
    .billet section {display:grid;justify-items:center;gap:9px;text-align:center;padding:20px;overflow-wrap:anywhere}
    .billet section>* {max-width:100%}
    .billet img {display:block;width:min(278px,66vw);height:auto;image-rendering:pixelated}
    .billet .prix {font-weight:700;color:#057565;background:#e9f8f5;border-radius:12px;padding:8px 14px}
    .billet .scan {border-block:1px dashed #b6cdd8;width:100%;display:grid;justify-items:center;padding:0 0 12px}
    .billet footer {padding:0 20px 20px;display:grid;gap:8px;text-align:center}
    .billet footer button {justify-content:center}
    .billet small {color:#426076;font-size:13px;line-height:1.5}
    .budget {display:grid;gap:10px;padding:14px;border-radius:14px;background:#f1f7fa}
    .budget progress {width:100%;accent-color:#137b83;height:12px}
    .modif { max-width:580px; }
    .fiche { display:grid; grid-template-columns:94px minmax(0,1fr); gap:18px; align-items:center; }
    .fiche app-photo-prestation,.jour { border-radius:16px; height:100px; overflow:hidden; }
    .jour { display:grid; place-content:center; color:var(--mb-primary-dark); background:var(--mb-primary-light); text-align:center; text-transform:uppercase; font-weight:700; }
    .jour b { font-size:27px; }
    .details { display:grid; gap:9px; }
    .compte { padding:14px 18px; background:linear-gradient(100deg,#eaf6fa,#f8f5ef); border-radius:14px; }
    .encours { color:var(--mb-success); font-size:14px; font-weight:700; }
    .recherche { max-width:310px; }
    .onglets button { padding:9px 13px; }
    .annulee { background:#fafafa; box-shadow:none; }
    @media(max-width:620px) { .fiche { grid-template-columns:1fr; gap:10px; } .fiche app-photo-prestation { height:145px; }
      .jour { display:none; } .recherche { max-width:none; } .onglets button { flex:1 1 40%; } }
    .ligne strong { font-size: 18px; color: var(--mb-primary-dark); }
    .annulation { border-left: 4px solid var(--mb-danger); padding-left: 16px; }
  `]
})
export class MesPrestationsComponent implements OnInit {
  private api = inject(PrestationService);
  private notification = inject(NotificationService);
  readonly prix = montant;
  readonly erreurPlaces = erreurPlaces;
  private readonly maintenant = toSignal(interval(15000).pipe(map(() => Date.now())), { initialValue: Date.now() });
  cloturee(limite:string) { return expiree(limite,this.maintenant()); }
  readonly duree = duree;
  readonly exporter = exporterAgenda;
  readonly onglets = ['Toutes', 'À venir', 'En cours', 'Terminées', 'Annulées'];
  recherche = '';
  horaire = '';
  options?: ChoixSejour;
  private chargementAction?: Subscription;
  get creneau() { return this.options?.creneaux.find(c => c.date === this.horaire); }
  get maximum() { return this.options ? plafond(this.options, this.creneau?.placesRestantes ?? 0) : 0; }
  get prochaines() { return this.lignes.filter(r => this.groupe(r) === 'À venir'); }
  get total() {
    return this.prochaines.some(r => r.prixTotal == null) ? null :
      this.prochaines.reduce((somme, r) => somme + (r.prixTotal ?? 0), 0);
  }
  ngOnDestroy() { this.chargementAction?.unsubscribe(); }
  nombre(titre: string) {
    return this.lignes.filter(r => titre === 'Toutes' || this.groupe(r) === titre).length;
  }
  onglet = 'Toutes';
  lignes: ReservationPrestationDTO[] = [];
  details: Record<number, ReservationPrestationDetailResponse> = {};
  ouverte?: number;
  action: 'modifier' | 'annuler' | 'detail' | null = null;
  places = 1;
  participants: string[] = [];
  invites: string[] = [];

  basculer(nom: string) {
    this.participants = this.participants.includes(nom)
      ? this.participants.filter(p => p !== nom) : [...this.participants, nom];
  }
  envoi = false;
  chargement = true;
  erreur = '';
  erreurAction = '';
  detailEnCours?: number;

  ngOnInit() { this.charger(); }

  groupe(r: ReservationPrestationDTO) {
    return r.statut === 'ANNULEE' ? 'Annulées' : r.terminee ? 'Terminées' : r.enCours ? 'En cours' : 'À venir';
  }

  get visibles() {
    const recherche = normaliser(this.recherche);
    return this.lignes.filter(r => (this.onglet === 'Toutes' || this.onglet === this.groupe(r))
      && normaliser([r.titre,r.rendezVous].join(' ')).includes(recherche));
  }

  charger() {
    this.chargementAction?.unsubscribe();
    this.chargement = true;
    this.erreur = '';
    this.action = null;
    this.details = {};
    this.api.mesReservations().pipe(timeout(15000)).subscribe({
      next: lignes => {
        this.lignes = this.trier(lignes);
        this.chargement = false;
      },
      error: e => {
        this.chargement = false;
        this.erreur = messagePrestation(e);
      },
    });
  }

  private trier(lignes: ReservationPrestationDTO[]) {
    const rang = (r: ReservationPrestationDTO) => r.statut === 'ANNULEE' ? 3 : r.terminee ? 2 : r.enCours ? 0 : 1;
    return [...lignes].sort((a,b) => rang(a) - rang(b) ||
      (rang(a) < 2 ? 1 : -1) * (a.creneau ?? '').localeCompare(b.creneau ?? ''));
  }

  billet?: {png:string;document:string; lignes:string[]};
  erreurBillet = '';
  telechargerBillet(format: 'billet' | 'qr') {
    if (!this.billet || this.billetOuvert == null) return;
    this.erreurBillet = '';
    const lien = document.createElement('a');
    try {
      const source = format === 'qr' ? this.billet.png : this.billet.document;
      if (!source?.startsWith('iVBORw0KGgo')) throw new Error('PNG invalide');
      const pixels = Uint8Array.from(atob(source), c => c.charCodeAt(0));
      const url = URL.createObjectURL(new Blob([pixels], {type: 'image/png'}));
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      lien.href = url;
      lien.download = `MarahbeBik-${format}-${this.billetOuvert}.png`;
      document.body.appendChild(lien);
      lien.click();
    } catch {
      this.erreurBillet = 'Impossible de préparer le fichier. Fermez le billet puis rouvrez-le.';
    } finally {
      lien.remove();
    }
  }
  fermerBillet() {
    this.erreurBillet = '';
    this.chargementAction?.unsubscribe();
    this.billet=undefined;
    this.billetOuvert=undefined;
    this.envoi=false;
  }
  billetOuvert?: number;
  afficherBillet(r:ReservationPrestationDTO, fenetre:HTMLDialogElement) {
    this.chargementAction?.unsubscribe();
    this.action=null;
    this.billet=undefined;
    this.billetOuvert=r.id;
    fenetre.showModal();
    this.envoi=true;
    this.chargementAction=this.api.billet(r.id).pipe(timeout(15000)).subscribe({
      next: b=>{this.billet={...b,lignes:b.texte.split('\n')};this.envoi=false;},
      error: e=>{fenetre.close();this.notification.error(messagePrestation(e));}
    });
  }
  ouvrir(r: ReservationPrestationDTO, action: 'modifier' | 'annuler' | 'detail') {
    this.chargementAction?.unsubscribe();
    this.billetOuvert = undefined;
    this.options = undefined;
    this.detailEnCours = undefined;
    this.horaire = r.creneau;
    this.ouverte = r.id;
    this.action = action;
    this.places = r.nombrePlaces;
    this.participants = [...r.participants];
    this.invites = [...(r.invites ?? [])];
    this.erreurAction = '';
    if (action === 'modifier') {
      this.detailEnCours = r.id;
      this.chargementAction = this.api.optionsModification(r.id).pipe(timeout(15000)).subscribe({
        next: choix => {
          this.detailEnCours = undefined;
          if (choix.motif) this.erreurAction = choix.motif;
          else this.options = choix;
        },
        error: e => {
          this.detailEnCours = undefined;
          this.erreurAction = messagePrestation(e);
        }
      });
      return;
    }
    if (action !== 'detail' || this.details[r.id]) return;
    this.detailEnCours = r.id;
    this.chargementAction = this.api.trouverDetailReservation(r.id).pipe(timeout(15000)).subscribe({
      next: detail => {
        this.details[r.id] = detail;
        if (this.detailEnCours === r.id) this.detailEnCours = undefined;
      },
      error: e => {
        if (this.detailEnCours !== r.id) return;
        this.detailEnCours = undefined;
        if (this.action === 'detail' && this.ouverte === r.id) this.erreurAction = messagePrestation(e);
      },
    });
  }

  get absents() {
    return this.participants.filter(nom => !this.options?.voyageurs.includes(nom));
  }

  valide() {
    return !!this.options && !erreurGroupe(this.options,this.places,this.invites,this.participants.length) && !!this.creneau && !this.creneau.motif && Number.isInteger(this.places)
      && this.places >= 1 && this.participants.length <= this.places && this.places <= this.maximum
      && this.participants.every(n => this.options?.voyageurs.includes(n));
  }

  change(r: ReservationPrestationDTO) {
    return JSON.stringify(this.invites) !== JSON.stringify(r.invites ?? []) || this.places !== r.nombrePlaces || this.horaire !== r.creneau ||
      this.participants.length !== r.participants.length || this.participants.some(n => !r.participants.includes(n));
  }

  confirmer(r: ReservationPrestationDTO) {
    const annuler = this.action === 'annuler';
    if (this.envoi || (annuler ? !r.annulable : this.action !== 'modifier' || !r.modifiable || !this.valide() || !this.change(r))) return;
    this.envoi = true;
    this.erreurAction = '';
    const requete = annuler ? this.api.annulerReservation(r.id, r.revision) : this.api.modifierReservation(r.id, {
      prestationId: r.prestationId, reservationSejourId: r.reservationSejourId,
      revision: r.revision, nombrePlaces: this.places, creneau: this.horaire, participants: this.participants, invites: this.invites, prixUnitaire: r.tarifModification
    });
    requete.pipe(timeout(25000)).subscribe({
      next: resultat => {
        this.lignes = this.trier(this.lignes.map(l => l.id === r.id ? resultat : l));
        if (annuler && this.onglet !== 'Toutes') this.onglet = 'Annulées';
        delete this.details[r.id];
        this.envoi = false;
        this.action = null;
        this.notification.success(annuler ? 'Votre réservation a été annulée.' : 'Votre réservation a été mise à jour.');
      },
      error: e => {
        this.envoi = false;
        this.erreurAction = !e.status || e.status >= 500
          ? 'La réponse ne nous est pas parvenue. Actualisez vos réservations avant de réessayer.'
          : messagePrestation(e);
      },
    });
  }
}
