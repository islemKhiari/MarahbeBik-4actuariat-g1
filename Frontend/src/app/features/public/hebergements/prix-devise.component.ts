import { Component, Input, OnChanges, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { Subscription } from 'rxjs';
import { environment } from '../../../../environments/environment';

interface PrixConverti {
  chambreId: number;
  prixTnd: number;
  devise: string;
  prixConverti: number;
  taux: number;
  dateTaux: string;
}

/** Affiche le prix d'une chambre en EUR, USD ou GBP (MS1 -> Frankfurter). */
@Component({
  selector: 'app-prix-devise',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="devise">
      <div class="ligne">
        <strong *ngIf="prix">≈ {{ prix.prixConverti | number: '1.2-2' }} {{ symboles[prix.devise] }} / nuit</strong>
        <span *ngIf="chargement">Conversion…</span>
        <span *ngIf="erreur">Conversion indisponible</span>
        <select [(ngModel)]="devise" (ngModelChange)="charger()" aria-label="Choisir la devise">
          <option value="EUR">EUR €</option>
          <option value="USD">USD $</option>
          <option value="GBP">GBP £</option>
        </select>
      </div>
      <small *ngIf="prix">Prix indicatif, taux du {{ prix.dateTaux | date: 'dd/MM/yyyy' }}. Paiement en dinars.</small>
    </div>
  `,
  styles: [
    `
      .devise { margin-bottom: 16px; }
      .ligne { display: flex; justify-content: space-between; align-items: center; gap: 10px; }
      select {
        padding: 6px 8px;
        border: 1px solid var(--mb-border);
        border-radius: 8px;
        background: #fff;
        color: var(--mb-text);
      }
      span, small { color: var(--mb-text-muted); }
    `,
  ],
})
export class PrixDeviseComponent implements OnChanges {
  @Input({ required: true }) chambreId!: number;

  private http = inject(HttpClient);
  private requete?: Subscription;

  readonly symboles: Record<string, string> = { EUR: '€', USD: '$', GBP: '£' };
  devise = 'EUR';
  prix: PrixConverti | null = null;
  chargement = false;
  erreur = false;

  ngOnChanges(): void {
    this.charger();
  }

  charger(): void {
    this.requete?.unsubscribe();
    this.prix = null;
    this.erreur = false;
    this.chargement = true;
    this.requete = this.http
      .get<PrixConverti>(`${environment.apiUrl}/chambres/${this.chambreId}/prix`, {
        params: { devise: this.devise },
      })
      .subscribe({
        next: (reponse) => {
          this.prix = reponse;
          this.chargement = false;
        },
        error: () => {
          this.erreur = true;
          this.chargement = false;
        },
      });
  }
}
