import { Component, computed, input, signal } from '@angular/core';
import { OffreHote } from '../../models/prestation.model';
import { bilan } from '../../utilities/statistiques-prestations';
import { montant } from '../../utilities/prestations';

@Component({
  selector:'app-statistiques-prestations', standalone:true,
  styles:[`
    :host{display:block;margin-bottom:18px;color:#143950}
    section{border:1px solid #d8e5eb;background:white;border-radius:20px;padding:clamp(14px,2vw,26px);box-shadow:0 4px 18px #123d5809}
    header,.rowstat,.caption,.circle{display:flex;align-items:center;gap:12px}
    header,.caption{justify-content:space-between;flex-wrap:wrap}
    h2{font-size:1.18rem;margin:0;color:#123c57}
    select{padding:8px 12px;border:1px solid #b8ced8;background:white;color:#193c50;border-radius:9px}
    .metrics{display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(min(165px,100%),1fr));margin:18px 0}
    article{padding:15px;border-radius:13px;background:#f1f7f9;display:grid;gap:5px}
    article:first-child{background:#104667;color:white}
    article strong{font-size:1.32rem;line-height:1.25}
    small,.caption{font-size:.82rem;line-height:1.45}
    .charts{display:grid;grid-template-columns:1fr 1.45fr;gap:24px;align-items:center;margin-bottom:14px}
    .circle{flex:none;width:112px;height:112px;border-radius:50%;justify-content:center}
    .circle b{background:#fff;width:84px;line-height:84px;text-align:center;border-radius:50%;font-size:1.3rem}
    .caption{gap:5px;margin-top:9px;overflow-wrap:anywhere}
    .bar{background:#e5eef1;height:8px;border-radius:8px;overflow:hidden;margin-top:4px}
    .bar span{display:block;background:linear-gradient(90deg,#126a9a,#24a993);height:100%;border-radius:8px}
    @media(max-width:700px){.charts{grid-template-columns:1fr}.metrics{grid-template-columns:1fr 1fr}article{padding:10px}article strong{font-size:1rem}}
  `],
  template:`
    @let b = stats();
    <section aria-label="Indicateurs des prestations">
      <header><h2>Activité des réservations</h2>
        <select aria-label="Mois de la prestation" [value]="periode()" (change)="mois.set($any($event.target).value)">
          <option value="">Toutes les dates</option>
          @for (m of periodes(); track m) { <option [value]="m">{{ libelle(m) }}</option> }
        </select>
      </header>
      <div class="metrics" aria-live="polite">
        <article><small>Montant confirmé</small><strong>{{ prix(b.montant) }}</strong><small>{{ b.incomplet ? 'Hors tarifs inconnus' : 'Hors annulations' }}</small></article>
        <article><small>Réservations</small><strong>{{ b.confirmees }}</strong><small>confirmées sur {{ b.total }}</small></article>
        <article><small>Participants</small><strong>{{ b.places }}</strong><small>dont {{ b.invites }} invités extérieurs</small></article>
        <article><small>Annulations</small><strong>{{ b.annulation == null ? '—' : b.annulation + ' %' }}</strong><small>{{ b.annulees }} réservation{{ b.annulees>1 ? 's' : '' }}</small></article>
      </div>
      @if (b.classement.length) {
        <div class="charts">
          <div class="rowstat">
            <div class="circle" [style.background]="'conic-gradient(#128473 '+(b.occupation || 0)+'%,#e5eef1 0)'">
              <b>{{ b.occupation == null ? '—' : b.occupation + '%' }}</b>
            </div>
            <div><strong>Remplissage</strong><br><small>{{ b.places }} places sur {{ b.capacite }}</small></div>
          </div>
          <div><strong>Activités les plus réservées</strong>
            @for (d of b.classement; track $index) {
              <div class="caption"><span>{{ d.titre }}</span><b>{{ d.places }} / {{ d.capacite }}</b></div>
              <div class="bar"><span [style.width.%]="d.capacite ? 100*d.places/d.capacite : 0"></span></div>
            }
          </div>
        </div>
      }
      <small>Par date d’activité, y compris les créneaux suspendus. Les montants correspondent aux réservations confirmées.</small>
    </section>
  `
})
export class StatistiquesPrestationsComponent {
  offres = input.required<OffreHote[]>();
  mois = signal('');
  periodes = computed(() => [...new Set(this.offres().flatMap(o => (o.prestation.creneaux ?? []).map(c => c.date.slice(0,7))))].sort());
  periode = computed(() => this.periodes().includes(this.mois()) ? this.mois() : '');
  stats = computed(() => bilan(this.offres(),this.periode()));
  prix = montant;
  libelle(m:string) { return new Date(m+'-01T12:00:00').toLocaleDateString('fr-FR',{year:'numeric',month:'long'}); }
}
