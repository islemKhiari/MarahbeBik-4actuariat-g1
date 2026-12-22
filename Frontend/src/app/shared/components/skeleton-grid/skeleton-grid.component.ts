import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-skeleton-grid',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="sk-grid">
      <div class="sk-card" *ngFor="let i of items">
        <div class="mb-skeleton sk-img"></div>
        <div class="mb-skeleton sk-line lg"></div>
        <div class="mb-skeleton sk-line md"></div>
        <div class="mb-skeleton sk-line sm"></div>
      </div>
    </div>
  `,
  styles: [
    `
      .sk-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
        gap: 28px 24px;
      }
      .sk-card {
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .sk-img {
        aspect-ratio: 4 / 3.3;
        border-radius: 14px;
      }
      .sk-line {
        height: 14px;
        &.lg { width: 80%; }
        &.md { width: 60%; }
        &.sm { width: 40%; height: 16px; }
      }
    `,
  ],
})
export class SkeletonGridComponent {
  @Input() count = 8;
  get items(): number[] {
    return Array.from({ length: this.count }, (_, i) => i);
  }
}
