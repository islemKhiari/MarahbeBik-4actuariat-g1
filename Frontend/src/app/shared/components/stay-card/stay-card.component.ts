import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import {
  faAngleLeft,
  faAngleRight,
  faCircle,
  faStar,
  faUsers,
  faBed,
} from '@fortawesome/free-solid-svg-icons';
import { MaisonResponse } from '../../models/hebergement.model';
import { FALLBACK_STAY_IMAGE, formatCurrencyTND } from '../../utilities/format.utils';

@Component({
  selector: 'app-stay-card',
  standalone: true,
  imports: [CommonModule, RouterLink, FontAwesomeModule],
  template: `
    <article class="stay-card mb-fade-up" [routerLink]="['/hebergements', maison.id]">
      <div class="stay-card__media">
        <img
          [src]="currentImage"
          [alt]="maison.nom"
          loading="lazy"
          (error)="onImgError($event)"
        />
        <span class="ville-badge">{{ maison.ville }}</span>

        <button
          *ngIf="images.length > 1 && currIdx > 0"
          type="button"
          class="carousel-btn left"
          (click)="prev($event)"
          aria-label="Photo précédente"
        >
          <fa-icon [icon]="faAngleLeft"></fa-icon>
        </button>
        <button
          *ngIf="images.length > 1 && currIdx < images.length - 1"
          type="button"
          class="carousel-btn right"
          (click)="next($event)"
          aria-label="Photo suivante"
        >
          <fa-icon [icon]="faAngleRight"></fa-icon>
        </button>

        <div class="carousel-dots" *ngIf="images.length > 1">
          <span
            *ngFor="let img of images.slice(0, 5); let i = index"
            [class.active]="currIdx === i"
            (click)="goTo($event, i)"
          ></span>
        </div>
      </div>

      <div class="stay-card__body">
        <div class="top-row">
          <h3>{{ maison.nom }}</h3>
          <span class="rating" *ngIf="moyenneNote !== null && moyenneNote > 0">
            <fa-icon [icon]="faStar"></fa-icon>
            {{ moyenneNote | number: '1.1-1' }}
          </span>
          <span class="score-badge" *ngIf="recommendationScore !== null">
            {{ recommendationScore | number: '1.0-1' }} ★ match
          </span>
        </div>

        <p class="address">{{ maison.adresse }}</p>

        <div class="meta-row">
          <span *ngIf="maison.chambres?.length">
            <fa-icon [icon]="faBed"></fa-icon>
            {{ maison.chambres.length }} chambre{{ maison.chambres.length > 1 ? 's' : '' }}
          </span>
          <span *ngIf="maxCapacite > 0">
            <fa-icon [icon]="faUsers"></fa-icon>
            Jusqu’à {{ maxCapacite }} pers.
          </span>
        </div>

        <div class="price-row" *ngIf="minPrix !== null; else noPrice">
          <strong>{{ formatPrice(minPrix) }}</strong>
          <span>/ nuit · dès</span>
        </div>
        <ng-template #noPrice>
          <div class="price-row muted"><span>Tarif sur demande</span></div>
        </ng-template>
      </div>
    </article>
  `,
  styles: [
    `
      .stay-card {
        cursor: pointer;
        display: flex;
        flex-direction: column;
        gap: 10px;
        transition: transform 0.2s ease;

        &:hover {
          transform: translateY(-3px);

          .carousel-btn {
            opacity: 1;
          }
          .stay-card__media img {
            transform: scale(1.03);
          }
        }
      }

      .stay-card__media {
        position: relative;
        aspect-ratio: 4 / 3.4;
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

      .ville-badge {
        position: absolute;
        top: 12px;
        left: 12px;
        background: rgba(255, 255, 255, 0.94);
        color: var(--mb-primary-dark);
        font-size: 12px;
        font-weight: 700;
        padding: 4px 10px;
        border-radius: 999px;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.12);
      }

      .carousel-btn {
        position: absolute;
        top: 50%;
        transform: translateY(-50%);
        width: 30px;
        height: 30px;
        border-radius: 50%;
        border: none;
        background: rgba(255, 255, 255, 0.92);
        color: var(--mb-text);
        cursor: pointer;
        display: grid;
        place-items: center;
        opacity: 0;
        transition: opacity 0.2s ease, transform 0.15s ease;
        box-shadow: 0 2px 6px rgba(0, 0, 0, 0.16);

        &.left { left: 10px; }
        &.right { right: 10px; }

        &:hover {
          transform: translateY(-50%) scale(1.06);
        }
      }

      .carousel-dots {
        position: absolute;
        bottom: 10px;
        left: 50%;
        transform: translateX(-50%);
        display: flex;
        gap: 6px;

        span {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: rgba(255, 255, 255, 0.6);
          cursor: pointer;
          transition: transform 0.15s ease, background-color 0.15s ease;

          &.active {
            background: #fff;
            transform: scale(1.25);
          }
        }
      }

      .stay-card__body {
        display: flex;
        flex-direction: column;
        gap: 4px;
      }

      .top-row {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;

        h3 {
          font-size: 15.5px;
          font-weight: 700;
          color: var(--mb-text);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
      }

      .rating {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        font-size: 13.5px;
        font-weight: 600;
        color: var(--mb-text);
        flex-shrink: 0;

        fa-icon {
          color: var(--mb-gold);
          font-size: 12px;
        }
      }

      .score-badge {
        background: var(--mb-primary-light);
        color: var(--mb-primary-dark);
        font-size: 11px;
        font-weight: 700;
        padding: 3px 8px;
        border-radius: 999px;
        flex-shrink: 0;
      }

      .address {
        font-size: 13.5px;
        color: var(--mb-text-muted);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .meta-row {
        display: flex;
        gap: 12px;
        font-size: 12.5px;
        color: var(--mb-text-muted);
        margin-top: 2px;

        span {
          display: inline-flex;
          align-items: center;
          gap: 5px;
        }
      }

      .price-row {
        margin-top: 4px;
        font-size: 14.5px;
        color: var(--mb-text-muted);

        strong {
          color: var(--mb-primary-dark);
          font-weight: 700;
          font-size: 15.5px;
          margin-right: 4px;
        }

        &.muted span {
          font-size: 13px;
          font-style: italic;
        }
      }
    `,
  ],
})
export class StayCardComponent {
  @Input({ required: true }) maison!: MaisonResponse;
  @Input() moyenneNote: number | null = null;
  @Input() recommendationScore: number | null = null;

  currIdx = 0;
  faAngleLeft = faAngleLeft;
  faAngleRight = faAngleRight;
  faCircle = faCircle;
  faStar = faStar;
  faUsers = faUsers;
  faBed = faBed;

  get images(): string[] {
    return this.maison.photos?.length ? this.maison.photos : [FALLBACK_STAY_IMAGE];
  }

  get currentImage(): string {
    return this.images[this.currIdx] ?? FALLBACK_STAY_IMAGE;
  }

  get minPrix(): number | null {
    if (!this.maison.chambres?.length) return null;
    return Math.min(...this.maison.chambres.map((c) => Number(c.prixParNuit)));
  }

  get maxCapacite(): number {
    if (!this.maison.chambres?.length) return 0;
    return Math.max(...this.maison.chambres.map((c) => Number(c.capacite)));
  }

  prev(ev: Event): void {
    ev.stopPropagation();
    ev.preventDefault();
    this.currIdx = Math.max(0, this.currIdx - 1);
  }

  next(ev: Event): void {
    ev.stopPropagation();
    ev.preventDefault();
    this.currIdx = Math.min(this.images.length - 1, this.currIdx + 1);
  }

  goTo(ev: Event, idx: number): void {
    ev.stopPropagation();
    ev.preventDefault();
    this.currIdx = idx;
  }

  onImgError(ev: Event): void {
    (ev.target as HTMLImageElement).src = FALLBACK_STAY_IMAGE;
  }

  formatPrice(value: number): string {
    return formatCurrencyTND(value);
  }
}
