import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  ModalBodyComponent,
  ModalComponent,
  ModalFooterComponent,
  ModalHeaderComponent,
  ModalTitleDirective,
} from '@coreui/angular';

@Component({
  selector: 'app-bo-confirm-modal',
  standalone: true,
  imports: [
    CommonModule,
    ModalComponent,
    ModalHeaderComponent,
    ModalTitleDirective,
    ModalBodyComponent,
    ModalFooterComponent,
  ],
  template: `
    <c-modal
      [visible]="visible"
      (visibleChange)="onVisibleChange($event)"
      alignment="center"
      backdrop="static"
    >
      <c-modal-header>
        <h5 cModalTitle>{{ title }}</h5>
        <button
          type="button"
          class="btn-close"
          aria-label="Fermer"
          (click)="cancelled.emit()"
        ></button>
      </c-modal-header>
      <c-modal-body>
        <p class="mb-0 bo-modal-message">{{ message }}</p>
      </c-modal-body>
      <c-modal-footer>
        <button
          type="button"
          class="bo-btn bo-btn--outline"
          [disabled]="busy"
          (click)="cancelled.emit()"
        >
          {{ cancelLabel }}
        </button>
        <button
          type="button"
          class="bo-btn"
          [class.bo-btn--danger]="danger"
          [class.bo-btn--primary]="!danger"
          [disabled]="busy"
          (click)="confirmed.emit()"
        >
          {{ busy ? 'Traitement…' : confirmLabel }}
        </button>
      </c-modal-footer>
    </c-modal>
  `,
  styles: [
    `
      .bo-modal-message {
        color: var(--mb-text);
        font-size: 14.5px;
        line-height: 1.55;
      }
    `,
  ],
})
export class BoConfirmModalComponent {
  @Input() visible = false;
  @Input() title = 'Confirmation';
  @Input() message = 'Voulez-vous vraiment effectuer cette action ?';
  @Input() confirmLabel = 'Confirmer';
  @Input() cancelLabel = 'Annuler';
  @Input() danger = true;
  @Input() busy = false;
  @Output() confirmed = new EventEmitter<void>();
  @Output() cancelled = new EventEmitter<void>();

  onVisibleChange(val: boolean): void {
    if (!val && this.visible) {
      this.cancelled.emit();
    }
  }
}

