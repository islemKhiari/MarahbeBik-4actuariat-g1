import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { PrestationDTO, getCategorieMeta } from '../../models/prestation.model';
import { IconePrestationComponent } from './icone-prestation.component';
import { PhotoPrestationComponent } from './photo-prestation.component';
import { duree, horairesConnus, prochain, montant } from '../../utilities/prestations';

@Component({
  selector: 'app-prestation-card',
  standalone: true,
  imports: [CommonModule, RouterLink, PhotoPrestationComponent, IconePrestationComponent],
  template: `
    <a class="prestation-card mb-fade-up" [queryParams]="parametres" [routerLink]="['/prestations', prestation.id]">
      <div class="prestation-card__media">
        <app-photo-prestation [url]="prestation.infos?.photos?.[0]" [titre]="prestation.titre" [categorie]="prestation.categorie" />
        @if (prestation.infos?.dureeMinutes; as minutes) {
          <span class="duree">{{ temps(minutes) }}</span>
        }
        <span
          class="cat-badge"
          [style.background-color]="meta.bgColor"
          [style.color]="meta.color"
        >
          <app-icone-prestation [nom]="meta.icon" />
          {{ meta.label }}
        </span>
      </div>

      <div class="prestation-card__body">
        <div class="top-row">
          <h3>{{ prestation.titre }}</h3>
        </div>

        @if (hebergementNom) {
          <p class="lieu"><app-icone-prestation nom="location_on" />{{ hebergementNom }}</p>
        }
        @if (prestation.description) { <p class="desc">{{ prestation.description }}</p> }

        @if (prochain(prestation); as c) {
        <div class="meta-row">
          <span class="meta-item">
            <app-icone-prestation nom="event" />
            {{ c.date | date: 'dd MMM yyyy · HH:mm' }}
          </span>
          <span class="meta-item">
            <app-icone-prestation nom="groups" />
            {{ c.placesRestantes }} place{{ c.placesRestantes > 1 ? 's' : '' }} restante{{ c.placesRestantes > 1 ? 's' : '' }}
          </span>
        </div>

        } @else if (!horairesConnus(prestation)) {
          <div class="meta-row">
            @if (prestation.date) { <span>{{ prestation.date | date:'dd MMM yyyy · HH:mm' }}</span> }
            <strong class="ferme">Disponibilité à vérifier</strong>
          </div>
        } @else { <strong class="ferme">Aucune place disponible</strong> }
        <div class="bottom-row">
          <div class="price">
            <strong>{{ formatPrice(prestation.prix) }}</strong>
            <span>/ personne</span>
          </div>
          <span class="fleche" aria-hidden="true">Voir <app-icone-prestation nom="arrow_forward" /></span>
        </div>
      </div>
    </a>
  `,
  styles: [
    `
      :host { display:block; min-width:0; }
      .prestation-card {
        height:100%; border:1px solid var(--mb-border); border-radius:20px;
        overflow:hidden; background:white; box-shadow:0 3px 15px #0a3a5a0b;
        &:focus-visible {outline:3px solid var(--mb-primary); outline-offset:3px;}
        color: inherit;
        text-decoration: none;
        cursor: pointer;
        display: flex;
        flex-direction: column;
        gap: 10px;
        transition: transform 0.2s ease;

        &:hover {
          transform: translateY(-3px);

          .prestation-card__media app-photo-prestation {
            transform: scale(1.04);
          }
        }
      }

      .prestation-card__media {
        position: relative;
        aspect-ratio: 5 / 3;
        overflow: hidden;
        background: #eef1f4;

        app-photo-prestation { transition:transform .35s ease; }
        .duree { position:absolute; bottom:10px; right:12px; background:#fff; color:var(--mb-primary-dark); border-radius:8px; padding:4px 9px; font-weight:700; font-size:12px; }
      }

      .cat-badge {
        position: absolute;
        top: 12px;
        left: 12px;
        display: inline-flex;
        align-items: center;
        gap: 5px;
        font-size: 12px;
        font-weight: 700;
        padding: 5px 11px;
        border-radius: 999px;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.12);

        app-icone-prestation {
          font-size: 15px;
        }
      }

      .prestation-card__body {
        padding:5px 16px 16px; flex:1; overflow-wrap:anywhere;
        display: flex;
        flex-direction: column;
        gap: 5px;
      }

      .top-row h3 {
        font-size: 18px;
        font-weight: 700;
        color: var(--mb-text);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .desc {
        font-size: 13.5px;
        color: var(--mb-text-muted);
        line-height: 1.45;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
        margin:4px 0;
      }

      .meta-row {
        display: flex;
        flex-wrap: wrap;
        gap: 8px; padding-bottom:10px;
        font-size: 12.5px;
        color: var(--mb-text-muted);
        margin-top: 2px;
      }

      .meta-item {
        display: inline-flex;
        align-items: center;
        gap: 4px;

        app-icone-prestation {
          font-size: 15px;
          color: var(--mb-primary);
        }
      }

      .ferme { font-size: 14px; color: var(--mb-accent-dark); }
      .bottom-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        margin-top:auto; padding-top:12px; border-top:1px solid var(--mb-border);
      }

      .price {
        font-size: 13.5px;
        color: var(--mb-text-muted);

        strong {
          color: var(--mb-primary-dark);
          font-size: 15.5px;
          font-weight: 700;
          margin-right: 3px;
        }
      }

      .lieu,.fleche { display:flex; align-items:center; gap:4px; font-size:13px; color:var(--mb-primary-dark); margin:0; }
      .fleche { font-weight:700; color:var(--mb-primary); }
      .lieu app-icone-prestation,.fleche app-icone-prestation { font-size:17px; }
    `,
  ],
})
export class PrestationCardComponent {
  @Input({ required: true }) prestation!: PrestationDTO;
  @Input() sejour = 0;
  @Input() date = '';
  @Input() places: number | null = null;
  get parametres() {
    return {sejour:this.sejour || null, date:this.date || null, places:this.places || null};
  }
  readonly temps = duree;
  readonly prochain = prochain;
  readonly horairesConnus = horairesConnus;
  @Input() hebergementNom: string | null = null;

  get meta() {
    return getCategorieMeta(this.prestation.categorie);
  }

  formatPrice(value: number): string {
    return montant(value);
  }
}
