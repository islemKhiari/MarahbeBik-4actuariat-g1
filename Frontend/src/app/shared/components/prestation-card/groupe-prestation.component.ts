import { Component, input, model } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ChoixSejour } from '../../models/prestation.model';
import { ControlePrestationDirective } from './controle-prestation.directive';
import { erreurInvite, erreurGroupe, residents } from '../../utilities/groupe-prestation';

@Component({
  selector: 'app-groupe-prestation', standalone: true, imports: [FormsModule,ControlePrestationDirective],
  styles: [`
    :host{display:grid;gap:9px;padding:15px;border-radius:14px;background:#eff7fb;color:#143751;font-size:.9rem}
    section{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px;align-items:center}section button{grid-column:2;grid-row:1}input{width:100%;min-width:0;border:1px solid #abc3d2;padding:10px;border-radius:9px}
    button{background:white;border:1px solid #a9c6db;color:#095c8b;border-radius:10px;padding:9px;cursor:pointer}
    small{line-height:1.5} [role=status]{color:#983800}
  `],
  template: `
    <strong>{{ sejour().maxInvites ? 'Composition du groupe' : 'Réservé aux personnes hébergées' }}</strong>
    <small>{{ residents(sejour()) }} personne(s) au séjour · {{ sejour().maxInvites }} invité(s) extérieur(s) maximum.
      Le nombre de places inclut les invités. L’hôte verra les noms saisis.</small>
    @for (nom of invites(); track $index; let i = $index) {
      <section>
        <input [mbControle]="erreurInvite(sejour(),invites(),i)" succes="Invité valide" [attr.aria-label]="'Nom de l’invité ' + (i+1)" placeholder="Prénom et nom" maxlength="100" [disabled]="envoi()"
          [ngModel]="nom" (ngModelChange)="modifier(i,$event)" />
        <button type="button" [disabled]="envoi()" (click)="retirer(i)">Retirer</button>
      </section>
    }
    @if (invites().length < sejour().maxInvites && invites().length < places()-1) {
      <button type="button" [disabled]="envoi()" (click)="ajouter()">+ Ajouter un invité extérieur</button>
    }
    @if (erreurGroupe(sejour(),places(),invites(),coches()); as erreur) {
      <small role="status">{{ erreur }}</small>
    } @else {
      <small>{{ places()-invites().length }} du séjour + {{ invites().length }} invité(s) = {{ places() }} place(s)</small>
    }
  `
})
export class GroupePrestationComponent {
  sejour = input.required<ChoixSejour>();
  invites = model.required<string[]>();
  places = input.required<number>();
  coches = input.required<number>();
  envoi = input(false);
  readonly residents = residents;
  readonly erreurInvite = erreurInvite;
  readonly erreurGroupe = erreurGroupe;
  ajouter() { this.invites.update(l => [...l, '']); }
  retirer(i: number) { this.invites.update(l => l.filter((_,j) => j !== i)); }
  modifier(i: number, nom: string) { this.invites.update(l => l.map((n,j) => i === j ? nom : n)); }
}
