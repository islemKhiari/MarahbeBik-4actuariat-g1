import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IconDirective } from '@coreui/icons-angular';

export type KpiTone = 'primary' | 'accent' | 'success' | 'warning' | 'danger' | 'teal';

@Component({
  selector: 'app-bo-kpi-card',
  standalone: true,
  imports: [CommonModule, IconDirective],
  template: `
    <div class="bo-kpi" [class]="'bo-kpi bo-kpi--' + tone">
      <div class="bo-kpi__icon" aria-hidden="true">
        <svg cIcon [name]="icon" size="lg"></svg>
      </div>
      <div class="bo-kpi__body">
        <span class="bo-kpi__label">{{ label }}</span>
        <strong class="bo-kpi__value">
          <ng-container *ngIf="!loading; else skeleton">{{ value }}</ng-container>
          <ng-template #skeleton>
            <span class="bo-kpi__skeleton"></span>
          </ng-template>
        </strong>
        <span class="bo-kpi__hint" *ngIf="hint">{{ hint }}</span>
      </div>
    </div>
  `,
  styles: [
    `
      .bo-kpi {
        display: flex;
        align-items: center;
        gap: 14px;
        padding: 18px 20px;
        background: #fff;
        border: 1px solid var(--mb-border);
        border-radius: var(--mb-radius-md);
        box-shadow: var(--mb-shadow-sm);
        transition: transform 0.15s ease, box-shadow 0.2s ease;
        height: 100%;
      }
      .bo-kpi:hover {
        transform: translateY(-2px);
        box-shadow: var(--mb-shadow-md);
      }
      .bo-kpi__icon {
        width: 48px;
        height: 48px;
        border-radius: 12px;
        display: grid;
        place-items: center;
        flex-shrink: 0;
      }
      .bo-kpi--primary .bo-kpi__icon {
        background: var(--mb-primary-light);
        color: var(--mb-primary);
      }
      .bo-kpi--accent .bo-kpi__icon {
        background: var(--mb-accent-light);
        color: var(--mb-accent);
      }
      .bo-kpi--success .bo-kpi__icon {
        background: var(--mb-success-bg);
        color: var(--mb-success);
      }
      .bo-kpi--warning .bo-kpi__icon {
        background: var(--mb-warning-bg);
        color: var(--mb-warning);
      }
      .bo-kpi--danger .bo-kpi__icon {
        background: var(--mb-danger-bg);
        color: var(--mb-danger);
      }
      .bo-kpi--teal .bo-kpi__icon {
        background: #e6f5f3;
        color: var(--mb-teal);
      }
      .bo-kpi__body {
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
      }
      .bo-kpi__label {
        font-size: 12.5px;
        font-weight: 600;
        color: var(--mb-text-muted);
        text-transform: uppercase;
        letter-spacing: 0.35px;
      }
      .bo-kpi__value {
        font-size: 24px;
        font-weight: 700;
        color: var(--mb-primary-dark);
        line-height: 1.2;
      }
      .bo-kpi__hint {
        font-size: 12px;
        color: var(--mb-text-muted);
      }
      .bo-kpi__skeleton {
        display: inline-block;
        width: 64px;
        height: 24px;
        border-radius: 6px;
        background: linear-gradient(90deg, #eff2f5 25%, #e2e7ec 50%, #eff2f5 75%);
        background-size: 200% 100%;
        animation: mb-shimmer 1.4s ease-in-out infinite;
      }
    `,
  ],
})
export class BoKpiCardComponent {
  @Input({ required: true }) label = '';
  @Input({ required: true }) value: string | number = 0;
  @Input() icon = 'cil-chart';
  @Input() tone: KpiTone = 'primary';
  @Input() hint = '';
  @Input() loading = false;
}

