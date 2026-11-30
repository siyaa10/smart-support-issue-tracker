import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TicketPriority } from '../../core/models/ticket.model';

@Component({
  selector: 'app-priority-badge',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="badge-priority" [ngClass]="priorityClass">
      <span class="indicator">●</span>
      {{ priority }}
    </span>
  `,
  styles: [`
    .indicator {
      font-size: 0.65rem;
      margin-right: 0.2rem;
    }
  `],
})
export class PriorityBadgeComponent {
  @Input({ required: true }) priority: TicketPriority = 'Medium';

  get priorityClass(): string {
    switch (this.priority) {
      case 'Critical':
        return 'priority-critical';
      case 'High':
        return 'priority-high';
      case 'Medium':
        return 'priority-medium';
      case 'Low':
        return 'priority-low';
      default:
        return 'priority-medium';
    }
  }
}
