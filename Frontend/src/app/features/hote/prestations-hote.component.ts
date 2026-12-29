import { MeteoHoteComponent } from '../../shared/components/prestation-card/meteo-hote.component';
import { libelleHoraire } from '../../shared/utilities/meteo-prestation';
import { ControlePrestationDirective } from '../../shared/components/prestation-card/controle-prestation.directive';
import { dateLimite, enMinutes, erreursOffre, expiree, preavis, Preavis } from '../../shared/utilities/formulaire-prestation';
import { StatistiquesPrestationsComponent } from '../../shared/components/prestation-card/statistiques-prestations.component';
import { CommonModule } from '@angular/common';
import { Component, inject, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Observable, firstValueFrom } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { NotificationService } from '../../core/services/notification.service';
import { PrestationService } from '../../core/services/prestation.service';
import { HebergementService } from '../../core/services/hebergement.service';
import { MaisonResponse } from '../../shared/models/hebergement.model';
import { CATEGORIES_PRESTATION, FormulaireOffre, OffreHote, PrestationDTO } from '../../shared/models/prestation.model';
import { messagePrestation, montant, normaliser, photoValide } from '../../shared/utilities/prestations';
import { PhotoPrestationComponent } from '../../shared/components/prestation-card/photo-prestation.component';
import { EmptyStateComponent } from '../../shared/components/empty-state/empty-state.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';

@Component({
  selector: 'app-prestations-hote',
  standalone: true,
  imports: [MeteoHoteComponent, ControlePrestationDirective, StatistiquesPrestationsComponent, CommonModule, FormsModule, EmptyStateComponent, StatusBadgeComponent, PhotoPrestationComponent],
  templateUrl: './prestations-hote.component.html',
  styleUrls: ['../../shared/prestations.scss'],
  styles: [`
    .stats, .champs { display: grid; grid-template-columns: repeat(auto-fit,minmax(min(210px,100%),1fr)); gap: 14px; }
    .barre-offres {display:flex;align-items:end;gap:12px;flex-wrap:wrap}
    .barre-offres label,.barre-offres input {flex:1 1 250px}
    .barre-offres>select{flex:0 1 230px}
    .onglets{display:flex;gap:4px;border-bottom:1px solid var(--mb-border);flex-wrap:wrap}
    .onglets button{border:0;border-bottom:3px solid transparent;background:transparent;color:#506779;padding:12px;font-weight:600;cursor:pointer}
    .onglets button[aria-pressed=true]{color:#075985;border-bottom-color:#0877a8}
    .stats .panel{padding:17px;gap:5px;font-size:14px}
    .stats .panel:first-child{background:#104667;color:white}
    .stats .panel:first-child strong{color:white}
    .offre .ligne:first-child{justify-content:flex-start;gap:16px}
    .offre h2{flex:1 1 200px}
    .offre .ouvert,.offre .suspendu{font-size:13px;padding:6px 12px;border-radius:99px;background:#e6f7ef}
    .offre .suspendu{background:#fff1df}
    .offre details,.offre>.actions,form h3{padding-top:16px;border-top:1px solid var(--mb-border)}
    .aide-redaction,.liens-photos{border:1px solid var(--mb-border);border-radius:13px;padding:14px}
    details[open]>summary{margin-bottom:12px}
    .stats strong { color: var(--mb-primary-dark); font-size: 25px; }
    .stats .panel { gap: 8px; }
    .horaire { display: grid; grid-template-columns: 1fr auto; gap: 10px; align-items: end; }
    .participant { padding-top: 14px; margin-top: 14px; border-top: 1px solid var(--mb-border); }
    .ouvert { color: var(--mb-success); }
    .suspendu { color: var(--mb-accent-dark); }
    form { scroll-margin-top: 90px; }
    .champs {align-items:start}
    .preavis {display:grid;grid-template-columns:minmax(0,1fr) minmax(100px,.7fr);gap:10px;align-items:start}
    .preavis label {font-size:13px}
    .conditions {display:grid;gap:10px;background:#f1f7fa;border-radius:14px;padding:16px}
    .conditions p {font-size:13px}
    .conditions .attention {color:#95390c}
    .complet {color:#08744c;font-weight:600}
    .compteur {font-weight:400;color:#53697b;font-size:12px}
    .etapes {display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px}
    .etapes span {font-size:13px;background:#edf4f7;padding:6px 12px;border-radius:14px}
    .etapes .pret {color:#08744c;background:#eaf8ef}
    .horaire {align-items:start}
    .horaire button {margin-top:22px}
    .vignette { height:118px; width:175px; border-radius:13px; }
    .galerie { display:grid;gap:6px;max-width:145px; }
    .galerie button { padding:6px;font-size:12px; }
    .apercu { display:flex; flex-wrap:wrap; gap:12px; }
    .apercu app-photo-prestation { width:130px; height:90px; border-radius:12px; }
  `]
})
export class PrestationsHoteComponent implements OnInit {
  private api = inject(PrestationService);
  private hebergements = inject(HebergementService);
  private auth = inject(AuthService);
  private notification = inject(NotificationService);
  readonly categories = CATEGORIES_PRESTATION;
  readonly libelleHoraire=libelleHoraire;
  ville(id:number){return this.maisons.find(m=>m.id===id)?.ville || '';}
  autres(f:FormulaireOffre,i:number){
    return [f.date,...f.autresHoraires].filter((_,j)=>i!==j).join('|');
  }
  readonly prix = montant;
  maisons: MaisonResponse[] = [];
  maison = 0;
  offres: OffreHote[] = [];
  chargement = false;
  envoi = false;
  erreur = '';
  erreurAction = '';
  photos = '';
  apercu: string[] = [];

  annulation:Preavis=preavis(1440);
  modification:Preavis=preavis(120);
  readonly dateLimite=dateLimite;
  readonly expiree=expiree;
  get erreurs() {
    const f=this.formulaire;
    return f ? erreursOffre(f,this.offres.find(o=>o.prestation.id===this.edition),
      this.modification,this.annulation,this.photos,photoValide) : {};
  }
  nombreErreurs(erreurs:Record<string,string>) { return Object.keys(erreurs).length; }
  verrouille(date:string) {
    const f=this.formulaire;
    if (!date || !f || [f.date,...f.autresHoraires].filter(d=>d?.slice(0,16)===date.slice(0,16)).length!==1) return false;
    return this.offres.find(o=>o.prestation.id===this.edition)?.reservations
      .some(r=>r.creneau.slice(0,16)===date.slice(0,16)) ?? false;
  }

  photo(i:number, principale:boolean) {
    const liste = [...this.apercu];
    const [url] = liste.splice(i,1);
    if (principale) liste.unshift(url);
    this.messagePhoto='';
    this.photos = liste.join('\n');
    this.verifierPhotos();
  }

  verifierPhotos() {
    const photos = this.photos.split(/\r?\n/).map(url => url.trim()).filter(Boolean);
    this.apercu = [];
    this.erreurAction = '';
    if (photos.length > 6 || new Set(photos).size !== photos.length || !photos.every(photoValide)) {
      return false;
    }
    this.apercu = photos;
    return true;
  }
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
    this.filtreOffre=this.rechercheOffre='';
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

  bilanOuvert=false;
  rechercheOffre='';
  filtreOffre='';
  get offresVisibles(){
    const q=normaliser(this.rechercheOffre);
    return this.offres.filter(({prestation:p})=>normaliser(p.titre || '').includes(q) &&
      (!this.filtreOffre || (this.filtreOffre==='alerte' ? !!p.alertesMeteo?.length :
        this.filtreOffre==='ouvert' ? p.active : !p.active)));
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

  mode = 'creer';
  langue = 'fr';
  proposition = '';
  source = '';
  messageIA = '';
  messagePhoto = '';
  erreurPhoto = false;
  generation = false;
  transfert = false;

  demande(f:FormulaireOffre) {
    return {titre:f.titre, description:f.description || '', categorie:f.categorie, mode:this.mode, langue:this.langue};
  }

  actuelle(f:FormulaireOffre) { return this.source === JSON.stringify(this.demande(f)); }

  async proposer(f:FormulaireOffre) {
    if (this.generation || this.envoi) return;
    this.generation = true;
    this.messageIA = this.proposition = '';
    this.source = JSON.stringify(this.demande(f));
    try {
      const resultat = await firstValueFrom(this.api.suggerer(this.demande(f)));
      if (this.formulaire === f) this.proposition = resultat;
    } catch (e:any) {
      if (this.formulaire === f) this.messageIA = e?.status===429 ? 'Patientez un instant avant de demander un autre texte.' : 'La rédaction est indisponible. Vous pouvez saisir votre texte directement.';
    } finally { this.generation = false; }
  }

  async importer(input:HTMLInputElement, f:FormulaireOffre) {
    const fichier = input.files?.[0];
    input.value = '';
    if (!fichier || this.transfert || this.envoi) return;
    this.messagePhoto = '';
    this.erreurPhoto = true;
    if (!this.verifierPhotos() || this.apercu.length >= 6) {
      this.messagePhoto = 'Vérifiez les liens ou retirez une photo avant cet ajout.';
      return;
    }
    if (!['image/jpeg','image/png','image/webp'].includes(fichier.type) || fichier.size > 8*1024*1024) {
      this.messagePhoto = 'Choisissez un fichier JPEG, PNG ou WebP de 8 Mo maximum.';
      return;
    }
    this.transfert = true;
    try {
      const image = await createImageBitmap(fichier);
      const toile = document.createElement('canvas');
      const facteur = Math.min(1,1600/Math.max(image.width,image.height));
      toile.width = Math.max(1,Math.round(image.width*facteur));
      toile.height = Math.max(1,Math.round(image.height*facteur));
      const ctx = toile.getContext('2d')!;
      ctx.fillStyle = 'white';
      ctx.fillRect(0,0,toile.width,toile.height);
      ctx.drawImage(image,0,0,toile.width,toile.height);
      image.close();
      if (this.formulaire !== f) return;
      const jpeg = toile.toDataURL('image/jpeg',0.85).split(',')[1];
      const url = await firstValueFrom(this.api.publierPhoto(jpeg));
      if (this.formulaire === f) {
        this.photos = [...this.apercu,url].join('\n');
        this.verifierPhotos();
        this.erreurPhoto = false;
        this.messagePhoto = 'Photo ajoutée. Enregistrez pour la conserver.';
      }
    } catch (e:any) {
      if (this.formulaire === f) this.messagePhoto = e?.status===422 ? 'Import indisponible. Ajoutez la photo par lien ou contactez l’administration.' : 'Import impossible. Essayez une autre photo ou ajoutez un lien.';
    } finally { this.transfert = false; }
  }

  ouvrir(offre?: OffreHote) {
    this.bilanOuvert=false;
    this.messageIA = this.messagePhoto = this.proposition = '';
    this.mode = offre ? 'ameliorer' : 'creer';
    this.erreurAction = '';
    this.supprimer = undefined;
    const p = offre?.prestation;
    this.edition = p?.id;
    this.annulation=preavis(Math.max(1440,p?.delaiAnnulationMinutes ?? 1440),p?.delaiAnnulationMois ?? 0);
    this.modification=preavis(p?.delaiModificationMinutes ?? 120);
    this.maisonFixe = !!offre?.reservations.length;
    this.photos = p?.infos?.photos?.join('\n') ?? '';
    this.apercu = [];
    this.formulaire = {
      infos: { dureeMinutes: p?.infos?.dureeMinutes ?? null, rendezVous: p?.infos?.rendezVous ?? '',
        inclus: p?.infos?.inclus ?? '', aPrevoir: p?.infos?.aPrevoir ?? '', photos: [] },
      titre: p?.titre ?? '', description: p?.description ?? '', hebergementId: p?.hebergementId ?? this.maison,
      categorie: p?.categorie ?? 'CULTURE', capaciteMax: p?.capaciteMax ?? 1, prix: p?.prix ?? 0,
      maxInvites: p ? p.maxInvites ?? Math.max(0,p.capaciteMax-1) : 0,
      delaiModificationMinutes: p?.delaiModificationMinutes ?? 120,
      delaiAnnulationMinutes: enMinutes(this.annulation),
      environnement:p?.environnement || null,
      motifSuspension: p?.motifSuspension,
      active: p?.ouverteParHote ?? p?.active ?? true, date: p?.date ?? '', autresHoraires: [...(p?.autresHoraires ?? [])]
    };
    this.verifierPhotos();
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
    if (this.envoi || this.transfert || this.generation || this.nombreErreurs(this.erreurs)) return;
    f.delaiModificationMinutes=enMinutes(this.modification);
    f.delaiAnnulationMinutes=enMinutes(this.annulation);
    f.delaiAnnulationMois=this.annulation.unite==='mois' ? this.annulation.valeur : 0;
    if (f.infos) {
      if (!this.verifierPhotos()) return;
      f.infos.photos=this.apercu;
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
