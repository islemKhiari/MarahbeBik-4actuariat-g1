import { Component, EventEmitter, Input, OnChanges, Output } from '@angular/core';
import { CategoriePrestation, Environnement } from '../../models/prestation.model';
import { analyse, alternatives, dansHorizon, instantTunis, libelleHoraire, niveaux, previsions } from '../../utilities/meteo-prestation';

@Component({
  standalone:true, selector:'app-meteo-hote',
  template:`
    @if (date) {
      <section aria-live="polite">
        <header><strong>{{ ville || 'Lieu à préciser' }} · {{ libelle(date) }}</strong>
          @if (bilan) { <b [attr.data-n]="bilan.niveau">{{ niveaux[bilan.niveau] }}</b> }
        </header>
        @if (message) { <small>{{ message }}</small> }
        @if (echec) { <button type="button" (click)="actualiser()">Réessayer</button> }
        @if (bilan; as a) {
          <span>{{ a.texte }}</span>
          @if (a.niveau===2) { <p>Conditions défavorables. Envisagez un autre horaire ou une solution à l’abri.</p> }
          @else if (a.niveau===1) { <p>Vérifiez les conditions avant le départ et prévoyez une solution de repli.</p> }
          @if (bloque) { <small>Ce créneau a déjà été réservé. Son horaire reste inchangé.</small> }
          @else if (choix.length) {
            <details [open]="a.niveau===2">
              <summary>Autres horaires · {{ choix.length }}</summary>
              <small>Dans les 72 h avant ou après, de 8 h à 21 h. Vérifiez aussi vos disponibilités.</small>
              @for (c of choix;track c.date) {
                <article><div><strong>{{ libelle(c.date) }}</strong> · {{ niveaux[c.niveau] }}<br>{{ c.texte }}</div>
                  <button type="button" (click)="appliquer.emit(c.date)">Choisir cet horaire</button></article>
              }
            </details>
          } @else if (a.niveau===2) { <small>Aucune alternative convenable dans cette fenêtre.</small> }
        }
        <small><a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Source météo</a> · <a href="https://www.geonames.org/" target="_blank" rel="noreferrer">Données géographiques</a></small>
      </section>
    }
  `,
  styles:[`
    section{display:grid;gap:9px;background:#eff7fa;border:1px solid #d4e7ee;color:#193e52;border-radius:16px;padding:16px;font-size:14px}
    header,article{display:flex;gap:8px;align-items:center;justify-content:space-between;flex-wrap:wrap}
    b{border-radius:16px;padding:5px 12px;background:#e2e7ea}
    b[data-n="0"]{background:#d6f4e6;color:#086642} b[data-n="1"]{background:#ffebcb;color:#884600} b[data-n="2"]{background:#ffe0dd;color:#9b231e}
    p{margin:0} article{border-top:1px solid #cbdfe6;padding:12px 0}
    small{display:block;color:#455e70;margin:4px 0} summary,a{color:#095e89;cursor:pointer;font-weight:600}
    button{background:#095e89;color:white;border:none;border-radius:9px;padding:9px 12px;cursor:pointer;justify-self:start}
  `]
})
export class MeteoHoteComponent implements OnChanges {
  @Input() ville='';
  @Input() date='';
  @Input() autres='';
  @Input() bloque=false;
  @Input() categorie!:CategoriePrestation;
  @Input() environnement?:Environnement|null;
  @Input() duree?:number|null;
  @Output() appliquer=new EventEmitter<string>();
  readonly niveaux=niveaux;
  readonly libelle=libelleHoraire;
  bilan?:ReturnType<typeof analyse>;
  choix:ReturnType<typeof alternatives>=[];
  message='';
  echec=false;
  private version=0;
  ngOnChanges(){ void this.actualiser(); }
  async actualiser(){
    const version=++this.version;
    this.bilan=undefined;
    this.choix=[];
    this.echec=false;
    if(!this.date || !this.ville){this.message='Sélectionnez une maison avec une ville.';return;}
    if(this.duree!=null && (!Number.isInteger(this.duree) || this.duree<1 || this.duree>1440)){this.message='Corrigez la durée pour évaluer cet horaire.';return;}
    if(instantTunis(this.date)<=Date.now()){this.message='Horaire passé.';return;}
    if(!dansHorizon(this.date)){this.message='Prévision disponible 15 jours avant la date.';return;}
    this.message='Consultation des prévisions…';
    try {
      const b=await previsions(this.ville);
      if(version!==this.version) return;
      const profil={categorie:this.categorie,environnement:this.environnement,
        infos:{dureeMinutes:this.duree||60,photos:[],aPrevoir:null,inclus:null,rendezVous:null}};
      this.bilan=analyse(b,this.date,profil);
      if(!this.bloque) this.choix=alternatives(b,this.date,profil,this.autres.split('|'));
      this.message='';
    } catch {
      if(version===this.version){this.message='Météo indisponible. Vous pouvez enregistrer votre offre.';this.echec=true;}
    }
  }
}
