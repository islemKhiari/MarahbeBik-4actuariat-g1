import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-bo-page-header',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="bo-page-header">
      <div>
        <h1 class="bo-page-header__title">{{ title }}</h1>
        <p class="bo-page-header__subtitle" *ngIf="subtitle">{{ subtitle }}</p>
      </div>
      <div class="bo-page-header__actions">
        <ng-content></ng-content>
      </div>
    </div>
  `,
  styles: [
    `
      .bo-page-header {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 16px;
        flex-wrap: wrap;
        margin-bottom: 22px;
      }
      .bo-page-header__title {
        font-family: var(--mb-font-display);
        font-size: 26px;
        font-weight: 700;
        color: var(--mb-primary-dark);
        margin: 0 0 4px;
      }
      .bo-page-header__subtitle {
        font-size: 14px;
        color: var(--mb-text-muted);
        margin: 0;
      }
      .bo-page-header__actions {
        display: flex;
        align-items: center;
        gap: 10px;
        flex-wrap: wrap;
      }
    `,
  ],
})
export class BoPageHeaderComponent {
  @Input({ required: true }) title = '';
  @Input() subtitle = '';
}

