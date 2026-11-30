import {
  Component,
  ChangeDetectionStrategy,
  inject,
  signal,
} from '@angular/core';
import { RouterModule, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { TicketStore } from '../../../state/ticket.store';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';
import { PriorityBadgeComponent } from '../../../shared/components/priority-badge.component';
import { LoadingSkeletonComponent } from '../../../shared/components/loading-skeleton.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';
import { ConfirmationModalComponent } from '../../../shared/components/confirmation-modal.component';
import { TicketStatus, TicketPriority, TicketCategory } from '../../../core/models/ticket.model';

@Component({
  selector: 'app-ticket-list',
  standalone: true,
  imports: [
    RouterModule,
    FormsModule,
    StatusBadgeComponent,
    PriorityBadgeComponent,
    LoadingSkeletonComponent,
    EmptyStateComponent,
    ConfirmationModalComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="tickets-page">
      <!-- Page Header -->
      <div class="page-header">
        <div>
          <h1 class="page-title">Support Tickets</h1>
          <p class="page-subtitle">
            {{ store.filteredTickets().length }} of {{ store.totalTicketsCount() }} tickets
            @if (store.activeFilterCount() > 0) {
              <span class="filter-active-badge">{{ store.activeFilterCount() }} filter{{ store.activeFilterCount() === 1 ? '' : 's' }} active</span>
            }
          </p>
        </div>
        <a routerLink="/tickets/new" class="btn-primary">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
          New Ticket
        </a>
      </div>

      <!-- Filter Bar -->
      <div class="filter-bar">
        <div class="filter-search">
          <svg class="search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
          </svg>
          <input
            type="text"
            class="filter-input filter-search-input"
            placeholder="Search by title or ticket code..."
            [ngModel]="store.filterCriteria().search"
            (ngModelChange)="store.setFilter({ search: $event })"
          />
        </div>

        <select class="filter-select" [ngModel]="store.filterCriteria().status" (ngModelChange)="store.setFilter({ status: $event })">
          <option value="ALL">All Statuses</option>
          <option value="Open">Open</option>
          <option value="In Progress">In Progress</option>
          <option value="Resolved">Resolved</option>
          <option value="Closed">Closed</option>
        </select>

        <select class="filter-select" [ngModel]="store.filterCriteria().priority" (ngModelChange)="store.setFilter({ priority: $event })">
          <option value="ALL">All Priorities</option>
          <option value="Critical">Critical</option>
          <option value="High">High</option>
          <option value="Medium">Medium</option>
          <option value="Low">Low</option>
        </select>

        <select class="filter-select" [ngModel]="store.filterCriteria().category" (ngModelChange)="store.setFilter({ category: $event })">
          <option value="ALL">All Categories</option>
          <option value="Technical Issue">Technical Issue</option>
          <option value="Bug Report">Bug Report</option>
          <option value="Feature Request">Feature Request</option>
          <option value="Account Issue">Account Issue</option>
          <option value="General Support">General Support</option>
        </select>

        <select class="filter-select" [ngModel]="store.filterCriteria().assignedToId" (ngModelChange)="store.setFilter({ assignedToId: $event })">
          <option value="ALL">All Assignees</option>
          @for (user of store.users(); track user.id) {
            <option [value]="user.id">{{ user.fullName }}</option>
          }
        </select>

        <div class="filter-date-group">
          <input type="date" class="filter-input filter-date" placeholder="From"
            [ngModel]="store.filterCriteria().dateFrom"
            (ngModelChange)="store.setFilter({ dateFrom: $event || null })" />
          <span class="date-sep">–</span>
          <input type="date" class="filter-input filter-date" placeholder="To"
            [ngModel]="store.filterCriteria().dateTo"
            (ngModelChange)="store.setFilter({ dateTo: $event || null })" />
        </div>

        <div class="filter-sort-group">
          <select class="filter-select filter-select-sm" [ngModel]="store.filterCriteria().sortBy" (ngModelChange)="store.setFilter({ sortBy: $event })">
            <option value="created_at">Date Created</option>
            <option value="due_date">Due Date</option>
            <option value="priority">Priority</option>
            <option value="status">Status</option>
            <option value="title">Title</option>
            <option value="ticket_code">Ticket Code</option>
          </select>
          <button class="sort-order-btn" (click)="toggleSortOrder()" title="Toggle sort direction">
            @if (store.filterCriteria().sortOrder === 'desc') {
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                <line x1="12" y1="5" x2="12" y2="19"/><polyline points="19 12 12 19 5 12"/>
              </svg>
            } @else {
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                <line x1="12" y1="19" x2="12" y2="5"/><polyline points="5 12 12 5 19 12"/>
              </svg>
            }
          </button>
        </div>

        @if (store.activeFilterCount() > 0) {
          <button class="btn-clear-filters" (click)="store.resetFilters()">
            Clear Filters
          </button>
        }
      </div>

      <!-- Loading State -->
      @if (store.isLoading()) {
        <div class="skeleton-rows">
          @for (i of [1,2,3,4,5]; track i) {
            <app-loading-skeleton height="60px" />
          }
        </div>
      }

      <!-- Error State -->
      @else if (store.error()) {
        <app-empty-state
          icon="error"
          title="Failed to load tickets"
          [message]="store.error()!"
        />
      }

      <!-- Empty State -->
      @else if (store.filteredTickets().length === 0) {
        <app-empty-state
          icon="tickets"
          title="No tickets found"
          [message]="store.activeFilterCount() > 0 ? 'No tickets match your current filters. Try adjusting or clearing them.' : 'No tickets yet. Create your first support ticket.'"
          [actionLabel]="store.activeFilterCount() === 0 ? 'Create Ticket' : 'Clear Filters'"
          [actionRoute]="store.activeFilterCount() === 0 ? '/tickets/new' : null"
          (actionClick)="store.activeFilterCount() > 0 && store.resetFilters()"
        />
      }

      <!-- Ticket Table -->
      @else {
        <div class="table-card">
          <div class="table-wrap">
            <table class="tickets-table">
              <thead>
                <tr>
                  <th>Ticket</th>
                  <th>Title</th>
                  <th>Category</th>
                  <th>Status</th>
                  <th>Priority</th>
                  <th>Assignee</th>
                  <th>Due Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                @for (ticket of store.filteredTickets(); track ticket.id) {
                  <tr class="ticket-row" [class.row-overdue]="isOverdue(ticket)">
                    <td>
                      <span class="ticket-code">{{ ticket.ticketCode }}</span>
                    </td>
                    <td class="title-cell">
                      <a [routerLink]="['/tickets', ticket.id]" class="ticket-link">
                        {{ ticket.title }}
                      </a>
                      @if (ticket.commentCount && ticket.commentCount > 0) {
                        <span class="comment-badge">
                          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/>
                          </svg>
                          {{ ticket.commentCount }}
                        </span>
                      }
                    </td>
                    <td><span class="category-pill">{{ ticket.category }}</span></td>
                    <td>
                      <app-status-badge [status]="ticket.status" />
                    </td>
                    <td>
                      <app-priority-badge [priority]="ticket.priority" />
                    </td>
                    <td class="assignee-cell">
                      @if (ticket.assignedTo) {
                        <span class="assignee-pill">{{ ticket.assignedTo.fullName }}</span>
                      } @else {
                        <span class="unassigned">Unassigned</span>
                      }
                    </td>
                    <td [class.overdue-date]="isOverdue(ticket)">
                      {{ formatDate(ticket.dueDate) }}
                    </td>
                    <td class="actions-cell">
                      <div class="action-buttons">
                        <a [routerLink]="['/tickets', ticket.id]" class="action-btn action-view" title="View">
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>
                          </svg>
                        </a>
                        <a [routerLink]="['/tickets', ticket.id, 'edit']" class="action-btn action-edit" title="Edit">
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/>
                            <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
                          </svg>
                        </a>
                        <button class="action-btn action-delete" title="Delete" (click)="confirmDelete(ticket.id, ticket.ticketCode)">
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/>
                            <path d="M10 11v6"/><path d="M14 11v6"/>
                            <path d="M9 6V4h6v2"/>
                          </svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }
    </div>

    <!-- Confirmation Modal -->
    @if (deleteTargetId()) {
      <app-confirmation-modal
        title="Delete Ticket"
        [message]="'Are you sure you want to delete ticket ' + deleteTargetCode() + '? This action cannot be undone.'"
        confirmLabel="Delete"
        confirmVariant="danger"
        (confirm)="executeDelete()"
        (cancel)="cancelDelete()"
      />
    }
  `,
  styles: [`
    .tickets-page { max-width: 1400px; }

    .page-header {
      display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 1.25rem;
    }
    .page-title { font-size: 1.75rem; font-weight: 800; color: #0f172a; margin: 0 0 0.25rem; letter-spacing: -0.025em; }
    .page-subtitle { font-size: 0.875rem; color: #64748b; margin: 0; display: flex; align-items: center; gap: 0.5rem; }
    .filter-active-badge {
      display: inline-flex; align-items: center; padding: 0.1rem 0.5rem;
      background: #4f46e5; color: #fff; border-radius: 9999px; font-size: 0.7rem; font-weight: 700;
    }
    .btn-primary {
      display: inline-flex; align-items: center; gap: 0.5rem; padding: 0.6rem 1.25rem;
      background: #4f46e5; color: #fff; border: none; border-radius: 8px; font-size: 0.875rem;
      font-weight: 600; cursor: pointer; text-decoration: none; transition: background 0.15s; white-space: nowrap;
      &:hover { background: #4338ca; }
    }

    .filter-bar {
      display: flex; flex-wrap: wrap; gap: 0.65rem; padding: 1rem 1.25rem;
      background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; margin-bottom: 1.25rem;
      align-items: center;
    }
    .filter-search {
      position: relative; flex: 1; min-width: 200px;
    }
    .search-icon { position: absolute; left: 0.75rem; top: 50%; transform: translateY(-50%); color: #94a3b8; pointer-events: none; }
    .filter-input {
      height: 36px; border: 1px solid #e2e8f0; border-radius: 8px; padding: 0 0.75rem;
      font-size: 0.84rem; color: #0f172a; background: #f8fafc; outline: none; transition: border-color 0.15s;
      &:focus { border-color: #4f46e5; background: #fff; }
    }
    .filter-search-input { width: 100%; padding-left: 2.25rem; }
    .filter-select {
      height: 36px; border: 1px solid #e2e8f0; border-radius: 8px; padding: 0 0.65rem;
      font-size: 0.84rem; color: #0f172a; background: #f8fafc; outline: none; cursor: pointer;
      transition: border-color 0.15s;
      &:focus { border-color: #4f46e5; }
    }
    .filter-select-sm { max-width: 140px; }
    .filter-date-group { display: flex; align-items: center; gap: 0.35rem; }
    .filter-date { width: 130px; }
    .date-sep { color: #94a3b8; font-size: 0.8rem; }
    .filter-sort-group { display: flex; align-items: center; gap: 0.3rem; }
    .sort-order-btn {
      width: 36px; height: 36px; display: flex; align-items: center; justify-content: center;
      border: 1px solid #e2e8f0; border-radius: 8px; background: #f8fafc; cursor: pointer;
      color: #475569; transition: all 0.15s;
      &:hover { border-color: #4f46e5; color: #4f46e5; background: #eff6ff; }
    }
    .btn-clear-filters {
      padding: 0.4rem 0.9rem; border: 1px solid #fca5a5; border-radius: 8px; background: #fff5f5;
      color: #dc2626; font-size: 0.8rem; font-weight: 600; cursor: pointer; transition: all 0.15s;
      white-space: nowrap;
      &:hover { background: #fef2f2; }
    }

    .skeleton-rows { display: flex; flex-direction: column; gap: 0.5rem; }

    .table-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; overflow: hidden; }
    .table-wrap { overflow-x: auto; }
    .tickets-table { width: 100%; border-collapse: collapse; font-size: 0.84rem; }
    .tickets-table th {
      text-align: left; padding: 0.75rem 1rem; font-size: 0.72rem; font-weight: 700;
      color: #64748b; text-transform: uppercase; letter-spacing: 0.04em;
      border-bottom: 2px solid #f1f5f9; white-space: nowrap; background: #f8fafc;
    }
    .tickets-table td { padding: 0.9rem 1rem; border-bottom: 1px solid #f1f5f9; vertical-align: middle; }
    .ticket-row {
      transition: background 0.1s; cursor: pointer;
      &:hover { background: #f8fafc; }
      &:last-child td { border-bottom: none; }
    }
    .row-overdue { background: #fff5f5; &:hover { background: #fef2f2; } }
    .ticket-code { font-family: 'JetBrains Mono', 'Courier New', monospace; font-weight: 700; color: #4f46e5; font-size: 0.8rem; white-space: nowrap; }
    .title-cell { max-width: 240px; }
    .ticket-link {
      color: #0f172a; font-weight: 600; text-decoration: none; display: block;
      white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
      &:hover { color: #4f46e5; }
    }
    .comment-badge {
      display: inline-flex; align-items: center; gap: 0.2rem;
      font-size: 0.7rem; color: #64748b; margin-top: 0.15rem;
    }
    .category-pill {
      display: inline-block; padding: 0.2rem 0.6rem; background: #f1f5f9;
      border-radius: 9999px; font-size: 0.72rem; color: #475569; font-weight: 500; white-space: nowrap;
    }
    .assignee-cell { white-space: nowrap; }
    .assignee-pill {
      display: inline-block; padding: 0.2rem 0.6rem; background: #eff6ff;
      border-radius: 9999px; font-size: 0.75rem; color: #3b82f6; font-weight: 500;
    }
    .unassigned { color: #94a3b8; font-size: 0.8rem; font-style: italic; }
    .overdue-date { color: #dc2626; font-weight: 700; }

    .actions-cell { white-space: nowrap; }
    .action-buttons { display: flex; gap: 0.3rem; }
    .action-btn {
      width: 30px; height: 30px; display: flex; align-items: center; justify-content: center;
      border-radius: 6px; border: none; cursor: pointer; transition: all 0.15s; text-decoration: none;
    }
    .action-view { background: #eff6ff; color: #3b82f6; &:hover { background: #dbeafe; } }
    .action-edit { background: #f0fdf4; color: #22c55e; &:hover { background: #dcfce7; } }
    .action-delete { background: #fff5f5; color: #ef4444; &:hover { background: #fef2f2; } }
  `],
})
export class TicketListComponent {
  readonly store = inject(TicketStore);
  private readonly router = inject(Router);

  readonly deleteTargetId = signal<string | null>(null);
  readonly deleteTargetCode = signal<string>('');

  toggleSortOrder(): void {
    const current = this.store.filterCriteria().sortOrder;
    this.store.setFilter({ sortOrder: current === 'desc' ? 'asc' : 'desc' });
  }

  isOverdue(ticket: { dueDate: string; status: string }): boolean {
    return (
      new Date(ticket.dueDate).getTime() < Date.now() &&
      ticket.status !== 'Resolved' &&
      ticket.status !== 'Closed'
    );
  }

  formatDate(dateStr: string): string {
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric',
    });
  }

  confirmDelete(id: string, code: string): void {
    this.deleteTargetId.set(id);
    this.deleteTargetCode.set(code);
  }

  cancelDelete(): void {
    this.deleteTargetId.set(null);
    this.deleteTargetCode.set('');
  }

  executeDelete(): void {
    const id = this.deleteTargetId();
    if (!id) return;
    this.store.deleteTicket(id).subscribe({
      complete: () => this.cancelDelete(),
      error: () => this.cancelDelete(),
    });
  }
}
