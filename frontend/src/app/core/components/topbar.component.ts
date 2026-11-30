import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { TicketStore } from '../../state/ticket.store';

@Component({
  selector: 'app-topbar',
  standalone: true,
  imports: [CommonModule, RouterModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="topbar">
      <div class="topbar-left">
        <div class="quick-stats-badge">
          <span class="live-dot"></span>
          <span>Live Synchronized State</span>
        </div>
        <div class="active-count-indicator">
          <span>Tickets: <strong>{{ ticketStore.totalTicketsCount() }}</strong></span>
          <span class="separator">/</span>
          <span>Overdue: <strong [class.has-overdue]="ticketStore.overdueTickets().length > 0">{{ ticketStore.overdueTickets().length }}</strong></span>
        </div>
      </div>

      <div class="topbar-right">
        <div class="user-profile">
          <img 
            src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150" 
            alt="Sarah Connor" 
            class="user-avatar" 
          />
          <div class="user-info">
            <span class="user-name">Sarah Connor</span>
            <span class="user-role">Team Lead (Admin)</span>
          </div>
        </div>
      </div>
    </header>
  `,
  styles: [`
    .topbar {
      height: 64px;
      background: #ffffff;
      border-bottom: 1px solid #e2e8f0;
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 2rem;
      position: sticky;
      top: 0;
      z-index: 100;
    }
    .topbar-left {
      display: flex;
      align-items: center;
      gap: 1.25rem;
    }
    .quick-stats-badge {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.3rem 0.75rem;
      background: #f1f5f9;
      border-radius: 9999px;
      font-size: 0.75rem;
      font-weight: 600;
      color: #475569;
    }
    .live-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: #10b981;
    }
    .active-count-indicator {
      font-size: 0.8125rem;
      color: #64748b;
      display: flex;
      align-items: center;
      gap: 0.4rem;
      strong { color: #0f172a; }
      .has-overdue { color: #dc2626; font-weight: 700; }
      .separator { color: #cbd5e1; }
    }
    .topbar-right {
      display: flex;
      align-items: center;
      gap: 1rem;
    }
    .user-profile {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      padding: 0.35rem 0.65rem;
      border-radius: 8px;
      border: 1px solid #e2e8f0;
      background: #f8fafc;
    }
    .user-avatar {
      width: 32px;
      height: 32px;
      border-radius: 50%;
      object-fit: cover;
    }
    .user-info {
      display: flex;
      flex-direction: column;
    }
    .user-name {
      font-size: 0.8125rem;
      font-weight: 600;
      color: #0f172a;
      line-height: 1.1;
    }
    .user-role {
      font-size: 0.7rem;
      color: #64748b;
    }
  `],
})
export class TopbarComponent {
  readonly ticketStore = inject(TicketStore);
}
