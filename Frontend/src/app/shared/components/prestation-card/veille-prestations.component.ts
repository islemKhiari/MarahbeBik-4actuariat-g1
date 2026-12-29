import { Component, Input, OnChanges, inject } from '@angular/core';
import { firstValueFrom, timeout } from 'rxjs';
import { OffreHote } from '../../models/prestation.model';
import { HebergementService } from '../../../core/services/hebergement.service';
import { PrestationService } from '../../../core/services/prestation.service';
import { analyse, Bulletin, libelleHoraire, niveaux, previsions, prochaines } from '../../utilities/meteo-prestation';

type Ligne=ReturnType<typeof prochaines>[number] & ReturnType<typeof analyse> &
  {ville:string;maison:string;envoyee:boolean;envoi?:boolean;erreur?:string};

@Component({
  standalone:true,selector:'app-veille-prestations',
  template:`
    <section class="bo-card p-3 mb-3">
      <header>
        <div><small>PRÉVISIONS · 48 PROCHAINES HEURES</small><h3>Surveillance météo</h3></div>
        <button type="button" class="bo-btn bo-btn--outline" (click)="charger()" [disabled]="attente">Actualiser</button>
      </header>
      @if(attente){<p role="status">Analyse des villes concernées…</p>}
      @else if(!lignes.length){<p>Aucune activité ouverte ou réservée dans les 48 prochaines heures.</p>}
      @else {
        <div class="indicateurs">
          <div><strong>{{ total }}</strong> prestations prévues · {{ lignes.length }} créneaux</div>
          <div><strong>{{ risques }}</strong> prestations à risque</div>
          <div><strong>{{ places }}</strong> places confirmées concernées</div>
        </div>
        <div class="barre" role="img" aria-label="Répartition des créneaux par niveau météo">
          @for(n of comptes;track $index){<span [attr.data-n]="$index" [style.flex-grow]="n"></span>}
        </div>
        <nav aria-label="Filtrer par conditions">
          <button type="button" [attr.aria-pressed]="filtre===-1" (click)="filtre=-1">Tous</button>
          @for(n of comptes;track $index){
            <button type="button" [attr.aria-pressed]="filtre===$index" (click)="filtre=$index">
              <i [attr.data-n]="$index"></i>{{ niveaux[$index] }} · {{ n }}
            </button>
          }
        </nav>
        <small>À risque = à surveiller ou défavorable. Les places sont comptées par créneau.</small>
        <nav aria-label="Filtrer par ville">
          <button type="button" [attr.aria-pressed]="!ville" (click)="ville=''">Toutes les villes</button>
          @for(v of villes;track v.nom){
            <button type="button" [attr.aria-pressed]="ville===v.nom" (click)="ville=v.nom">{{ v.nom }} · {{ v.risque }}/{{ v.total }} à risque</button>
          }
        </nav>
        <div class="liste">
          @for(l of visibles;track l.p.id+'-'+l.date){
              <article>
                <div><strong>{{ l.p.titre }} · {{ libelle(l.date) }}</strong>
                  <small>{{ l.maison }} · {{ l.ville }} · {{ l.inscrits }} {{ l.inscrits===1 ? 'place confirmée' : 'places confirmées' }}</small>
                  <span><i [attr.data-n]="l.niveau"></i>{{ niveaux[l.niveau] }} · {{ l.texte }}</span>
                  <details><summary>Voir les détails</summary>
                    <p>{{ l.p.description || 'Sans description' }}</p>
                    <small>Prestation #{{ l.p.id }} · {{ l.p.categorie }} · {{ l.p.capaciteMax }} places · {{ l.p.prix }} DT / personne</small>
                  </details>
                </div>
                @if(l.envoyee){ <b role="status">Hôte averti</b> }
                @else if(l.niveau===1 || l.niveau===2){
                  <button type="button" class="bo-btn bo-btn--outline" [disabled]="l.envoi" (click)="prevenir(l)">
                    {{ l.envoi ? 'Envoi…' : 'Prévenir l’hôte' }}
                  </button>
                }
                @if(l.erreur){<span role="alert">{{l.erreur}}</span>}
              </article>
          } @empty { <p>Aucun créneau pour ces filtres.</p> }
        </div>
        <small>Les alertes apparaissent dans l’espace hôte. Les réservations restent valables. ·
          <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Source météo</a> · <a href="https://www.geonames.org/" target="_blank" rel="noreferrer">Données géographiques</a>
        </small>
      }
    </section>
  `,
  styles:[`
    section{display:grid;gap:14px;color:#183950} header,article,nav{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
    nav{justify-content:flex-start;gap:6px} small{display:block;color:#526979} h3,p{margin:4px 0}
    .indicateurs{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(190px,100%),1fr));gap:10px}
    .indicateurs div{padding:15px;background:#eef6f9;border-radius:12px;font-size:14px}
    .indicateurs strong{display:block;font-size:28px;color:#0e5177} .barre{display:flex;height:14px;border-radius:8px;overflow:hidden}
    [data-n="0"]{background:#168363}[data-n="1"]{background:#e59323}[data-n="2"]{background:#c13f39}[data-n="3"]{background:#98a6b6}
    nav button{padding:6px 12px;background:white;border:1px solid #d7e2ec;border-radius:24px;color:#234862;font-size:13px}
    nav button[aria-pressed=true]{background:#163f5a;color:white} i{display:inline-block;width:10px;height:10px;margin-right:6px;border-radius:50%}
    article{border-top:1px solid #e1eaf0;padding:13px 0;font-size:14px;overflow-wrap:anywhere} .liste{max-height:410px;overflow:auto}
    b{color:#087455} summary{cursor:pointer;color:#075b89} [role=alert]{color:#ae3029}
  `]
})
export class VeillePrestationsComponent implements OnChanges {
  private maisons=inject(HebergementService);
  private api=inject(PrestationService);
  @Input() offres:OffreHote[]=[];
  readonly niveaux=niveaux;
  readonly libelle=libelleHoraire;
  lignes:Ligne[]=[];
  comptes:number[]=[];
  villes:{nom:string;risque:number;total:number}[]=[];
  total=0; risques=0; places=0; filtre=-1; ville=''; attente=false;
  get visibles(){return this.lignes.filter(l=>(this.filtre<0 || this.filtre===l.niveau) && (!this.ville || this.ville===l.ville));}
  private version=0;
  ngOnChanges(){void this.charger();}
  async charger(){
    const version=++this.version;
    this.attente=true;
    const lignes=prochaines(this.offres);
    const maisons=lignes.length ? await firstValueFrom(this.maisons.listerMaisons().pipe(timeout(10000))).catch(()=>[]) : [];
    const index=new Map(maisons.map(m=>[m.id,m] as const));
    const villes=[...new Set(lignes.map(l=>index.get(l.p.hebergementId)?.ville?.trim()||'').filter(Boolean))];
    const bulletins=new Map<string,Bulletin>();
    const file=[...villes];
    await Promise.all(Array.from({length:Math.min(4,file.length)},async()=>{
      while(file.length && version===this.version){
        const nom=file.shift()!;
        try{bulletins.set(nom,await previsions(nom));}catch{ /* Conserver la ligne sans évaluation. */ }
      }
    }));
    if(version!==this.version)return;
    this.lignes=lignes.map(l=>{
      const m=index.get(l.p.hebergementId);
      const ville=m?.ville?.trim() || 'Ville inconnue';
      return {...l,ville,maison:m?.nom||'Maison #'+l.p.hebergementId,
        envoyee:!!l.p.alertesMeteo?.includes(l.date),...analyse(bulletins.get(ville),l.date,l.p)};
    });
    const risques=this.lignes.filter(l=>l.niveau===1 || l.niveau===2);
    this.total=new Set(lignes.map(l=>l.p.id)).size;
    this.risques=new Set(risques.map(l=>l.p.id)).size;
    this.places=risques.reduce((n,l)=>n+l.inscrits,0);
    this.comptes=niveaux.map((_,i)=>this.lignes.filter(l=>l.niveau===i).length);
    this.villes=[...new Set(this.lignes.map(l=>l.ville))].map(nom=>({nom,risque:risques.filter(l=>l.ville===nom).length,
      total:this.lignes.filter(l=>l.ville===nom).length}));
    this.ville=''; this.filtre=-1; this.attente=false;
  }
  async prevenir(l:Ligne){
    if(l.envoi || l.envoyee)return;
    l.envoi=true; l.erreur='';
    try{
      const p=await firstValueFrom(this.api.prevenir(l.p.id,l.date));
      l.p.alertesMeteo=p.alertesMeteo;
      l.envoyee=true;
    } catch { l.erreur='Alerte non confirmée. Actualisez les prestations.'; }
    finally{l.envoi=false;}
  }
}
