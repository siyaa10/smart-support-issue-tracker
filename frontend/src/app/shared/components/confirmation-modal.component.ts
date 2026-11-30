import { Component, Input, Output, EventEmitter, ChangeDetectionStrategy } from '@angular/core';

@Component({
  selector: 'app-confirmation-modal',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="modal-backdrop" (click)="cancel.emit()">
      <div class="modal-card" (click)="$event.stopPropagation()">
        <div class="modal-header">
          <div class="modal-icon" [class.icon-danger]="confirmVariant === 'danger'">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/>
            </svg>
          </div>
          <div>
            <h3 class="modal-title">{{ title }}</h3>
            <p class="modal-message">{{ message }}</p>
          </div>
        </div>
        <div class="modal-actions">
          <button class="btn-cancel-modal" (click)="cancel.emit()">Cancel</button>
          <button
            class="btn-confirm-modal"
            [class.btn-danger]="confirmVariant === 'danger'"
            (click)="confirm.emit()"
          >
            {{ confirmLabel }}
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .modal-backdrop {
      position: fixed; inset: 0; background: rgba(15,23,42,0.6); backdrop-filter: blur(4px);
      display: flex; align-items: center; justify-content: center; z-index: 1000;
      animation: fadeIn 0.15s ease-out;
    }
    .modal-card {
      background: #fff; border-radius: 14px; max-width: 440px; width: 90%; padding: 1.5rem;
      box-shadow: 0 20px 40px -8px rgba(0,0,0,0.2); border: 1px solid #e2e8f0;
      animation: slideUp 0.2s ease-out;
    }
    .modal-header { display: flex; gap: 1rem; margin-bottom: 1.5rem; }
    .modal-icon {
      width: 44px; height: 44px; border-radius: 10px; display: flex; align-items: center;
      justify-content: center; flex-shrink: 0; background: #f1f5f9; color: #64748b;
    }
    .icon-danger { background: #fef2f2; color: #dc2626; }
    .modal-title { font-size: 1.1rem; font-weight: 700; color: #0f172a; margin: 0 0 0.3rem; }
    .modal-message { font-size: 0.875rem; color: #64748b; line-height: 1.5; margin: 0; }
    .modal-actions { display: flex; justify-content: flex-end; gap: 0.75rem; }
    .btn-cancel-modal {
      padding: 0.6rem 1.25rem; border: 1px solid #e2e8f0; border-radius: 8px; background: #fff;
      font-size: 0.875rem; font-weight: 600; color: #475569; cursor: pointer; transition: all 0.15s;
      &:hover { border-color: #94a3b8; background: #f8fafc; }
    }
    .btn-confirm-modal {
      padding: 0.6rem 1.25rem; border: 1px solid #e2e8f0; border-radius: 8px; background: #f8fafc;
      font-size: 0.875rem; font-weight: 600; color: #0f172a; cursor: pointer; transition: all 0.15s;
    }
    .btn-danger { background: #ef4444; border-color: #ef4444; color: #fff; &:hover { background: #dc2626; } }
    @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
    @keyframes slideUp { from { transform: translateY(12px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
  `],
})
export class ConfirmationModalComponent {
  @Input() title: string = 'Confirm Action';
  @Input() message: string = 'Are you sure you want to proceed?';
  @Input() confirmLabel: string = 'Confirm';
  @Input() confirmVariant: 'default' | 'danger' = 'default';
  @Output() confirm = new EventEmitter<void>();
  @Output() cancel = new EventEmitter<void>();
}
