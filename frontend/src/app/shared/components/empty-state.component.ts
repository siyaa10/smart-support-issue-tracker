import { Component, Input, Output, EventEmitter, ChangeDetectionStrategy } from '@angular/core';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-empty-state',
  standalone: true,
  imports: [RouterModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="empty-state-card">
      <div class="empty-icon">
        @if (icon === 'error') {
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/>
          </svg>
        } @else if (icon === 'chart') {
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/>
            <line x1="6" y1="20" x2="6" y2="14"/><line x1="2" y1="20" x2="22" y2="20"/>
          </svg>
        } @else {
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <path d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>
          </svg>
        }
      </div>
      <h3 class="empty-title">{{ title }}</h3>
      <p class="empty-desc">{{ message }}</p>
      @if (actionLabel && actionRoute) {
        <a [routerLink]="actionRoute" class="empty-action-btn">{{ actionLabel }}</a>
      } @else if (actionLabel) {
        <button class="empty-action-btn" (click)="actionClick.emit()">{{ actionLabel }}</button>
      }
    </div>
  `,
  styles: [`
    .empty-state-card {
      display: flex; flex-direction: column; align-items: center; justify-content: center;
      padding: 3.5rem 1.5rem; background: #ffffff; border: 1px dashed #cbd5e1;
      border-radius: 12px; text-align: center; margin: 1rem 0;
    }
    .empty-icon {
      color: #94a3b8; margin-bottom: 1rem; background: #f8fafc;
      padding: 1rem; border-radius: 50%;
    }
    .empty-title { font-size: 1.1rem; font-weight: 700; color: #0f172a; margin: 0 0 0.35rem; }
    .empty-desc { font-size: 0.875rem; color: #64748b; max-width: 400px; margin: 0 0 1.25rem; line-height: 1.5; }
    .empty-action-btn {
      display: inline-flex; align-items: center; padding: 0.55rem 1.25rem;
      background: #4f46e5; color: #fff; border: none; border-radius: 8px; font-size: 0.875rem;
      font-weight: 600; cursor: pointer; text-decoration: none; transition: background 0.15s;
      &:hover { background: #4338ca; }
    }
  `],
})
export class EmptyStateComponent {
  @Input() title: string = 'Nothing here';
  @Input() message: string = 'No data to display.';
  @Input() icon: string = 'tickets';
  @Input() actionLabel?: string;
  @Input() actionRoute?: string | null;
  @Output() actionClick = new EventEmitter<void>();
}
