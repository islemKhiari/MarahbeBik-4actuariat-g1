import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FontAwesomeModule } from '@fortawesome/angular-fontawesome';
import { faStar as faStarSolid } from '@fortawesome/free-solid-svg-icons';
import { faStar as faStarRegular } from '@fortawesome/free-regular-svg-icons';

@Component({
  selector: 'app-star-rating',
  standalone: true,
  imports: [CommonModule, FontAwesomeModule],
  template: `
    <div class="stars" [class.interactive]="!readonly">
      <button
        *ngFor="let star of stars"
        type="button"
        [disabled]="readonly"
        (click)="select(star)"
        (mouseenter)="!readonly && (hovered = star)"
        (mouseleave)="hovered = 0"
        [attr.aria-label]="'Note ' + star + ' sur 5'"
      >
        <fa-icon
          [icon]="(hovered || value) >= star ? faStarSolid : faStarRegular"
          [class.filled]="(hovered || value) >= star"
        ></fa-icon>
      </button>
    </div>
  `,
  styles: [
    `
      .stars {
        display: inline-flex;
        align-items: center;
        gap: 3px;

        button {
          border: none;
          background: transparent;
          padding: 2px;
          font-size: 16px;
          color: #cbd2d9;
          cursor: default;
          transition: transform 0.12s ease;

          .filled {
            color: var(--mb-gold);
          }
        }

        &.interactive button {
          cursor: pointer;
          font-size: 22px;

          &:hover {
            transform: scale(1.15);
          }
        }
      }
    `,
  ],
})
export class StarRatingComponent {
  @Input() value = 0;
  @Input() readonly = true;
  @Output() valueChange = new EventEmitter<number>();

  stars = [1, 2, 3, 4, 5];
  hovered = 0;
  faStarSolid = faStarSolid;
  faStarRegular = faStarRegular;

  select(star: number): void {
    if (this.readonly) return;
    this.value = star;
    this.valueChange.emit(star);
  }
}
