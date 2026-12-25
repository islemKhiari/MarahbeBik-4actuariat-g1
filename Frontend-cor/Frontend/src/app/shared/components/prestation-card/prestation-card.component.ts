import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { PrestationDTO, getCategorieMeta } from '../../models/prestation.model';
import { horairesConnus, prochain, montant } from '../../utilities/prestations';

@Component({
  selector: 'app-prestation-card',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <a class="prestation-card mb-fade-up" [queryParams]="sejour ? { sejour } : {}" [routerLink]="['/prestations', prestation.id]">
      <div class="prestation-card__media">
        <img [src]="meta.image" [alt]="prestation.titre" loading="lazy" />
        <span
          class="cat-badge"
          [style.background-color]="meta.bgColor"
          [style.color]="meta.color"
        >
          <span class="material-symbols-outlined">{{ meta.icon }}</span>
          {{ meta.label }}
        </span>
      </div>

      <div class="prestation-card__body">
        <div class="top-row">
          <h3>{{ prestation.titre }}</h3>
        </div>

        <p class="desc">{{ prestation.description }}</p>

        @if (prochain(prestation); as c) {
        <div class="meta-row">
          <span class="meta-item">
            <span class="material-symbols-outlined">event</span>
            {{ c.date | date: 'dd MMM yyyy · HH:mm' }}
          </span>
          <span class="meta-item">
            <span class="material-symbols-outlined">groups</span>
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
          <span class="hebergement-chip" *ngIf="hebergementNom">
            <span class="material-symbols-outlined">home</span>
            {{ hebergementNom }}
          </span>
        </div>
      </div>
    </a>
  `,
  styles: [
    `
      .prestation-card {
        color: inherit;
        text-decoration: none;
        cursor: pointer;
        display: flex;
        flex-direction: column;
        gap: 10px;
        transition: transform 0.2s ease;

        &:hover {
          transform: translateY(-3px);

          .prestation-card__media img {
            transform: scale(1.04);
          }
        }
      }

      .prestation-card__media {
        position: relative;
        aspect-ratio: 4 / 3.2;
        border-radius: 14px;
        overflow: hidden;
        background: #eef1f4;

        img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          display: block;
          transition: transform 0.35s ease;
        }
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

        .material-symbols-outlined {
          font-size: 15px;
        }
      }

      .prestation-card__body {
        display: flex;
        flex-direction: column;
        gap: 5px;
      }

      .top-row h3 {
        font-size: 15.5px;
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
        min-height: 39px;
      }

      .meta-row {
        display: flex;
        flex-wrap: wrap;
        gap: 12px;
        font-size: 12.5px;
        color: var(--mb-text-muted);
        margin-top: 2px;
      }

      .meta-item {
        display: inline-flex;
        align-items: center;
        gap: 4px;

        .material-symbols-outlined {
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
        margin-top: 4px;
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

      .hebergement-chip {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        font-size: 11.5px;
        color: var(--mb-primary-dark);
        background: var(--mb-primary-light);
        padding: 3px 8px;
        border-radius: 999px;
        max-width: 150px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;

        .material-symbols-outlined {
          font-size: 13px;
        }
      }
    `,
  ],
})
export class PrestationCardComponent {
  @Input({ required: true }) prestation!: PrestationDTO;
  @Input() sejour = 0;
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
