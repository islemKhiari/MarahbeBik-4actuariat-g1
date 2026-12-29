import { Component, Input, OnChanges, SimpleChanges } from '@angular/core';
import { Bulletin, conditions, dansHorizon, itineraire, previsions } from '../../utilities/meteo-prestation';

@Component({
  selector:'app-conditions-prestation',
  standalone:true,
  template:`
    @if (lien || (ville && date)) {
      <aside>
        @if (lien) {
          <a [href]="lien" target="_blank" rel="noopener noreferrer">Voir l’itinéraire vers la maison ↗</a>
          <small>{{ adresse }} · {{ ville }}</small>
        }
        @if (ville && date) {
          <strong>Météo à {{ ville }} · {{ date.slice(8,10) }}/{{ date.slice(5,7) }} à {{ date.slice(11,13) }} h</strong>
          @if (!possible) { <small>Prévisions disponibles à partir de 15 jours avant l’activité.</small> }
          @else {
            @if (bulletin) {
              <span role="status">{{ resume || 'Prévision indisponible pour cette heure.' }}</span>
            } @else {
              <button type="button" (click)="charger()" [disabled]="attente">
                {{ attente ? 'Recherche en cours…' : erreur ? 'Réessayer' : 'Voir la météo de cet horaire' }}
              </button>
              @if (erreur) { <small role="status">Prévisions indisponibles pour cette ville.</small> }
            }
            <small><a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Source météo</a> · <a href="https://www.geonames.org/" target="_blank" rel="noopener noreferrer">Données géographiques</a></small>
          }
        }
      </aside>
    }
  `,
  styles:[`
    aside{display:grid;gap:6px;padding:16px;margin:16px 0;border-radius:16px;background:#eef7fa;color:#164763}
    a,button{color:#075c8a;font-weight:600}
    strong{margin-top:5px;font-size:14px}
    button{border:1px solid #a6c9db;background:white;border-radius:20px;padding:8px 14px;justify-self:start;cursor:pointer}
    small{color:#456173}
  `]
})
export class ConditionsPrestationComponent implements OnChanges {
  @Input() ville = '';
  @Input() adresse = '';
  @Input() date = '';
  bulletin?:Bulletin;
  attente=false;
  erreur=false;
  possible=false;
  lien='';
  get resume() { return this.bulletin ? conditions(this.bulletin,this.date) : ''; }

  ngOnChanges(changements:SimpleChanges) {
    this.lien = itineraire(this.adresse,this.ville);
    this.possible = dansHorizon(this.date);
    if (changements['ville']) {
      this.bulletin = undefined;
      this.erreur = this.attente = false;
    }
  }

  async charger() {
    const ville = this.ville;
    this.attente=true;
    this.erreur=false;
    try {
      const b = await previsions(ville);
      if (ville===this.ville) this.bulletin=b;
    } catch {
      if (ville===this.ville) this.erreur=true;
    } finally {
      if (ville===this.ville) this.attente=false;
    }
  }
}
