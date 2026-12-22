import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-empty-state',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="empty-state">
      <span class="material-symbols-outlined empty-icon" [class.warn]="tone === 'warning'">
        {{ icon }}
      </span>
      <h3>{{ title }}</h3>
      <p>{{ message }}</p>
      <button
        *ngIf="actionLabel"
        type="button"
        class="mb-btn-primary"
        (click)="action.emit()"
      >
        {{ actionLabel }}
      </button>
    </div>
  `,
  styles: [
    `
      .empty-state {
        text-align: center;
        padding: 56px 24px;
        background: var(--mb-sand);
        border: 1px dashed var(--mb-border);
        border-radius: var(--mb-radius-lg);
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 12px;
      }
      .empty-icon {
        font-size: 48px;
        color: var(--mb-primary);
        &.warn { color: var(--mb-accent); }
      }
      h3 {
        font-size: 20px;
        font-weight: 700;
        color: var(--mb-primary-dark);
      }
      p {
        max-width: 520px;
        font-size: 14.5px;
        line-height: 1.55;
        color: var(--mb-text-muted);
      }
    `,
  ],
})
export class EmptyStateComponent {
  @Input() icon = 'search_off';
  @Input() title = 'Aucun résultat';
  @Input() message = '';
  @Input() tone: 'default' | 'warning' = 'default';
  @Input() actionLabel = '';
  @Output() action = new EventEmitter<void>();
}
