import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  imports: [CommonModule],
  template: `
    <span class="status-badge" [ngClass]="variantClass">{{ label }}</span>
  `,
  styles: [
    `
      .status-badge {
        display: inline-flex;
        align-items: center;
        padding: 4px 10px;
        border-radius: 999px;
        font-size: 11.5px;
        font-weight: 700;
        letter-spacing: 0.3px;
        text-transform: uppercase;

        &.success {
          background: var(--mb-success-bg);
          color: var(--mb-success);
        }
        &.danger {
          background: var(--mb-danger-bg);
          color: var(--mb-danger);
        }
        &.warning {
          background: var(--mb-warning-bg);
          color: var(--mb-warning);
        }
        &.info {
          background: var(--mb-primary-light);
          color: var(--mb-primary-dark);
        }
      }
    `,
  ],
})
export class StatusBadgeComponent {
  @Input({ required: true }) status = '';

  get label(): string {
    const map: Record<string, string> = {
      CONFIRMEE: 'Confirmée',
      ANNULEE: 'Annulée',
      TERMINEE: 'Terminée',
      PUBLIE: 'Publié',
      EN_ATTENTE: 'En attente',
      MASQUE: 'Masqué',
      REJETE: 'Rejeté',
      TRAITE: 'Traité',
    };
    return map[this.status] ?? this.status;
  }

  get variantClass(): string {
    switch (this.status) {
      case 'CONFIRMEE':
      case 'PUBLIE':
      case 'TRAITE':
        return 'success';
      case 'ANNULEE':
      case 'REJETE':
        return 'danger';
      case 'EN_ATTENTE':
      case 'MASQUE':
        return 'warning';
      default:
        return 'info';
    }
  }
}
