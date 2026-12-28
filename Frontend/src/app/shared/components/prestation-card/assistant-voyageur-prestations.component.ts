import { Component, Input, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom, timeout } from 'rxjs';
import { PrestationService } from '../../../core/services/prestation.service';
import { PrestationDTO, getCategorieMeta } from '../../models/prestation.model';
import { Criteres, offresVerifiees, autresCriteres } from '../../utilities/recherche-prestations';
import { montant } from '../../utilities/prestations';
import { libelleHoraire } from '../../utilities/meteo-prestation';

@Component({
  selector:'app-assistant-voyageur-prestations',standalone:true,imports:[FormsModule,RouterLink],
  template:`
    <section>
      <header><div><strong>Une idée d’activité ?</strong>
        <p>Une sortie en famille, un atelier, une balade… Dites-nous ce qui vous tente.</p></div>
        <button type="button" (click)="ouvert=!ouvert" [attr.aria-expanded]="ouvert">{{ ouvert ? 'Fermer' : 'Trouver une idée' }}</button>
      </header>
      @if(ouvert){
        <form (ngSubmit)="chercher()">
          <label for="question-voyageur">Que souhaitez-vous faire ?</label>
          <div class="exemples">
            @for (idee of exemples;track idee) {
              <button type="button" [disabled]="attente" (click)="effacer();question=idee">{{ idee }}</button>
            }
          </div>
          <textarea id="question-voyageur" rows="2" name="question" [(ngModel)]="question" [disabled]="attente"
            (ngModelChange)="effacer()" maxlength="500" placeholder="Je suis à Hammamet avec mes deux enfants. Que faire pour 250 DT au total ?"></textarea>
          <button [disabled]="attente || question.trim().length<4">{{ attente ? 'Recherche en cours…' : 'Voir les activités' }}</button>
        </form>
        <div aria-live="polite">
          @if(erreur){<p role="alert">{{ erreur }}</p>}
          @if(criteres;as c){
            <p><strong>{{ c.places }} participant{{ c.places > 1 ? 's' : '' }}</strong> · {{ c.budget==null?'Tous les tarifs':prix(c.budget)+' maximum pour le groupe' }}
            {{ c.ville ? ' · '+c.ville : '' }} {{ c.categorie ? ' · '+meta(c.categorie).label : '' }}
            {{ c.debut ? ' · Dès le '+jour(c.debut) : '' }} {{ c.fin ? ' · Jusqu’au '+jour(c.fin) : '' }}</p>
            @if(c.enfants){<small>Les enfants sont inclus dans le nombre de places. Vérifiez les conditions d’âge avec l’hôte.</small>}
            @if(resultats.length){
              <p>Prochains créneaux disponibles · Prix pour le groupe</p>
              @for(r of resultats;track r.p.id){
                <a [routerLink]="['/prestations',r.p.id]" [queryParams]="{places:c.places,date:r.date.slice(0,10),horaire:r.date}">
                  <div><strong>{{ r.p.titre }}</strong><small>{{ villes.get(r.p.hebergementId) || meta(r.p.categorie).label }} · {{ libelle(r.date) }} · {{ r.libres }} {{ r.libres === 1 ? 'place libre' : 'places libres' }}</small></div>
                  <b>{{ prix(r.total) }} →</b>
                </a>
              }
            } @else {
              <div class="vide">
                <strong>Aucun créneau ne correspond à votre recherche.</strong>
                @if (options.length) {
                  <p>Gardez votre groupe et changez un critère.</p>
                  <div class="exemples">
                    @for(option of options;track option.titre){
                      <button type="button" (click)="afficher(option.criteres)">{{option.titre}}</button>
                    }
                  </div>
                } @else { <p>Essayez une autre ville, une autre date ou un budget différent.</p> }
              </div>
            }
            @if (initial && c!==initial) { <button type="button" class="retour" (click)="afficher(initial)">Revenir à ma recherche</button> }
          }
        </div>
      }
    </section>
  `,
  styles:[`
    section{background:linear-gradient(110deg,#e8f5f6,#f2f6fc);border:1px solid #cde4eb;color:#163d59;border-radius:18px;padding:18px 22px;margin:0 0 22px}
    .exemples{display:flex;flex-wrap:wrap;gap:6px}.exemples button{font-size:13px;color:#155679;background:white;border:1px solid #c1dbe8;padding:7px 12px}
    header,a{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px}
    .vide{padding:15px;background:white;border-radius:14px;margin-top:12px}
    .retour{margin-top:12px;background:transparent;color:#095782;text-decoration:underline;padding:6px 0}
    button:hover:not(:disabled){box-shadow:0 3px 10px #123a5224}
    header strong{font-size:19px} p{margin:5px 0;font-size:14px} small{display:block;color:#486379}
    button{cursor:pointer;border:0;background:#0a5b87;border-radius:25px;color:white;padding:10px 18px;font-weight:600;justify-self:start}
    button:disabled{opacity:.6;cursor:default} form{display:grid;gap:8px;margin:16px 0}
    textarea,a{border:1px solid #c8dde7;background:white;border-radius:12px;padding:14px;color:#144765;font:inherit;min-width:0}
    a{margin-top:9px;text-decoration:none} a:hover{border-color:#117591} [role=alert]{color:#962619}
  `]
})
export class AssistantVoyageurPrestationsComponent {
  @Input() villes=new Map<number,string>();
  readonly exemples=['Une activité culturelle à Tunis pour deux', 'Une excursion pour 150 DT maximum', 'Du sport ce week-end'];
  readonly prix=montant;
  readonly meta=getCategorieMeta;
  readonly libelle=libelleHoraire;
  private api=inject(PrestationService);
  ouvert=false; question=''; erreur=''; attente=false;
  criteres?:Criteres;
  resultats:ReturnType<typeof offresVerifiees>=[];
  initial?:Criteres;
  private offres:PrestationDTO[]=[];
  options:ReturnType<typeof autresCriteres>=[];
  jour(d:string){return d.split('-').reverse().join('/');}
  afficher(c:Criteres){
    this.criteres=c;
    this.resultats=offresVerifiees(this.offres,c,this.villes);
    this.options=this.resultats.length ? [] : autresCriteres(this.offres,c,this.villes);
  }
  private version=0;
  effacer(){this.version++;this.initial=this.criteres=undefined;this.resultats=[];this.erreur='';}
  async chercher(){
    if(this.attente || this.question.trim().length<4)return;
    this.effacer();
    const version=this.version;
    this.attente=true;
    try{
      const c:Criteres=JSON.parse(await firstValueFrom(this.api.comprendre(this.question.trim())));
      if(version!==this.version)return;
      const offres=await firstValueFrom(this.api.listerPrestations().pipe(timeout(15000)));
      if(version!==this.version)return;
      if(c.ville && !this.villes.size){this.erreur='Villes indisponibles. Actualisez la page.';return;}
      this.offres=offres;
      this.initial=c;
      this.afficher(c);
    } catch(e:any){
      if(version===this.version)this.erreur=e?.status===422 ? 'Précisez le nombre de personnes, la ville ou votre budget.' : 'La recherche est indisponible pour le moment. Essayez les filtres du catalogue.';
    } finally { if(version===this.version)this.attente=false; }
  }
}
