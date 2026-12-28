import { Component, Input, OnChanges, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Subscription } from 'rxjs';
import { environment } from '../../../../environments/environment';

interface Prevision {
  date: string;
  description: string;
  temperatureMin: number | null;
  temperatureMax: number | null;
  probabilitePluie: number | null;
}

interface MeteoResponse {
  maisonId: number;
  ville: string;
  previsions: Prevision[];
  source: string;
}

/** Affiche la météo de la ville d'une maison (MS1 -> Open-Meteo). */
@Component({
  selector: 'app-meteo-maison',
  standalone: true,
  imports: [CommonModule],
  template: `
    <section class="meteo">
      <h2>Météo{{ meteo ? ' à ' + meteo.ville : '' }}</h2>

      <p *ngIf="chargement" class="info">Chargement de la météo…</p>
      <p *ngIf="erreur" class="info">La météo est momentanément indisponible.</p>

      <ng-container *ngIf="meteo">
        <div class="jours">
          <article class="jour" *ngFor="let p of meteo.previsions">
            <strong>{{ p.date | date: 'EEE dd/MM' }}</strong>
            <span class="icone" aria-hidden="true">{{ icone(p.description) }}</span>
            <span>{{ p.description }}</span>
            <span class="temp">
              {{ p.temperatureMax | number: '1.0-0' }}° / {{ p.temperatureMin | number: '1.0-0' }}°
            </span>
            <small *ngIf="p.probabilitePluie !== null">Pluie : {{ p.probabilitePluie }} %</small>
          </article>
        </div>
      </ng-container>
    </section>
  `,
  styles: [
    `
      .meteo { padding: 28px 0; border-bottom: 1px solid var(--mb-border); }
      h2 {
        font-family: var(--mb-font-display);
        font-size: 23px;
        color: var(--mb-primary-dark);
        margin-bottom: 14px;
      }
      .jours { display: grid; grid-template-columns: repeat(auto-fit, minmax(110px, 1fr)); gap: 10px; }
      .jour {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 4px;
        padding: 12px 8px;
        border: 1px solid var(--mb-border);
        border-radius: 14px;
        font-size: 14px;
        text-align: center;
      }
      .icone { font-size: 28px; line-height: 1.2; }
      .temp { font-weight: 700; }
      .info, small { color: var(--mb-text-muted); }
      .source { display: block; margin-top: 10px; }
    `,
  ],
})
export class MeteoMaisonComponent implements OnChanges {
  @Input({ required: true }) maisonId!: number;

  private http = inject(HttpClient);
  private requete?: Subscription;

  meteo: MeteoResponse | null = null;
  chargement = false;
  erreur = false;

  ngOnChanges(): void {
    this.requete?.unsubscribe();
    this.meteo = null;
    this.erreur = false;
    this.chargement = true;
    this.requete = this.http
      .get<MeteoResponse>(`${environment.apiUrl}/maisons/${this.maisonId}/meteo`, {
        params: { jours: 5 },
      })
      .subscribe({
        next: (reponse) => {
          this.meteo = reponse;
          this.chargement = false;
        },
        error: () => {
          this.erreur = true;
          this.chargement = false;
        },
      });
  }

  icone(description: string): string {
    const icones: Record<string, string> = {
      'Ciel dégagé': '☀️',
      'Peu nuageux': '🌤️',
      Couvert: '☁️',
      Brouillard: '🌫️',
      Bruine: '🌦️',
      Pluie: '🌧️',
      Averses: '🌦️',
      Neige: '❄️',
      Orage: '⛈️',
    };
    return icones[description] ?? '🌡️';
  }
}
