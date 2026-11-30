import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, tap, catchError, throwError, forkJoin } from 'rxjs';
import { TicketApiService } from '../core/services/ticket-api.service';
import { NotificationService } from '../core/services/notification.service';
import {
  Ticket,
  TicketDetail,
  TicketFilterCriteria,
  INITIAL_FILTER_CRITERIA,
  CreateTicketDto,
  UpdateTicketDto,
  TicketStatus,
} from '../core/models/ticket.model';
import { User } from '../core/models/user.model';
import { DashboardSummary } from '../core/models/dashboard.model';

@Injectable({ providedIn: 'root' })
export class TicketStore {
  private readonly ticketApi = inject(TicketApiService);
  private readonly notification = inject(NotificationService);

  // --- Private Writable Signals (Strict Encapsulation) ---
  private readonly _tickets = signal<Ticket[]>([]);
  private readonly _selectedTicket = signal<TicketDetail | null>(null);
  private readonly _users = signal<User[]>([]);
  private readonly _dashboardSummary = signal<DashboardSummary | null>(null);
  private readonly _filterCriteria = signal<TicketFilterCriteria>(INITIAL_FILTER_CRITERIA);
  private readonly _isLoading = signal<boolean>(false);
  private readonly _error = signal<string | null>(null);

  // --- Exposed Readonly Signals ---
  readonly tickets = this._tickets.asReadonly();
  readonly selectedTicket = this._selectedTicket.asReadonly();
  readonly users = this._users.asReadonly();
  readonly dashboardSummary = this._dashboardSummary.asReadonly();
  readonly filterCriteria = this._filterCriteria.asReadonly();
  readonly isLoading = this._isLoading.asReadonly();
  readonly error = this._error.asReadonly();

  // --- Computed Signals (Derived Reactive State) ---

  // 1. Multi-Criteria Filtered & Sorted Tickets
  readonly filteredTickets = computed(() => {
    const list = this._tickets();
    const criteria = this._filterCriteria();
    const search = criteria.search.trim().toLowerCase();

    return list
      .filter((t) => {
        // Text Search (title or ticketCode)
        if (search) {
          const matchTitle = t.title.toLowerCase().includes(search);
          const matchCode = t.ticketCode.toLowerCase().includes(search);
          if (!matchTitle && !matchCode) return false;
        }

        // Category Filter
        if (criteria.category !== 'ALL' && t.category !== criteria.category) {
          return false;
        }

        // Status Filter
        if (criteria.status !== 'ALL' && t.status !== criteria.status) {
          return false;
        }

        // Priority Filter
        if (criteria.priority !== 'ALL' && t.priority !== criteria.priority) {
          return false;
        }

        // Assigned User Filter
        if (criteria.assignedToId !== 'ALL' && t.assignedTo?.id !== criteria.assignedToId) {
          return false;
        }

        // Date Range: dateFrom (inclusive of 00:00:00)
        if (criteria.dateFrom) {
          const fromTimestamp = new Date(criteria.dateFrom).setHours(0, 0, 0, 0);
          if (new Date(t.createdAt).getTime() < fromTimestamp) return false;
        }

        // Date Range: dateTo (inclusive of 23:59:59.999 end of day)
        if (criteria.dateTo) {
          const toTimestamp = new Date(criteria.dateTo).setHours(23, 59, 59, 999);
          if (new Date(t.createdAt).getTime() > toTimestamp) return false;
        }

        return true;
      })
      .sort((a, b) => this.compareTickets(a, b, criteria.sortBy, criteria.sortOrder));
  });

  // 2. Active Filter Count Indicator
  readonly activeFilterCount = computed(() => {
    const c = this._filterCriteria();
    let count = 0;
    if (c.search.trim() !== '') count++;
    if (c.category !== 'ALL') count++;
    if (c.status !== 'ALL') count++;
    if (c.priority !== 'ALL') count++;
    if (c.assignedToId !== 'ALL') count++;
    if (c.dateFrom !== null) count++;
    if (c.dateTo !== null) count++;
    return count;
  });

  // 3. Real-Time Status Breakdown Counts
  readonly totalTicketsCount = computed(() => this._tickets().length);

  readonly statusCounts = computed(() => {
    const list = this._tickets();
    return {
      open: list.filter((t) => t.status === 'Open').length,
      inProgress: list.filter((t) => t.status === 'In Progress').length,
      resolved: list.filter((t) => t.status === 'Resolved').length,
      closed: list.filter((t) => t.status === 'Closed').length,
    };
  });

  // 4. Real-Time Priority Breakdown Counts
  readonly priorityCounts = computed(() => {
    const list = this._tickets();
    return {
      low: list.filter((t) => t.priority === 'Low').length,
      medium: list.filter((t) => t.priority === 'Medium').length,
      high: list.filter((t) => t.priority === 'High').length,
      critical: list.filter((t) => t.priority === 'Critical').length,
    };
  });

  // 5. High-Priority Tickets (High or Critical, not resolved/closed)
  readonly highPriorityTickets = computed(() => {
    return this._tickets().filter(
      (t) => (t.priority === 'High' || t.priority === 'Critical') && t.status !== 'Resolved' && t.status !== 'Closed'
    );
  });

  // 6. Overdue Tickets (due_date < now AND status != Resolved AND status != Closed)
  readonly overdueTickets = computed(() => {
    const now = Date.now();
    return this._tickets().filter(
      (t) => new Date(t.dueDate).getTime() < now && t.status !== 'Resolved' && t.status !== 'Closed'
    );
  });

  // 7. Recent Tickets (top 5 updated descending)
  readonly recentTickets = computed(() => {
    return [...this._tickets()]
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .slice(0, 5);
  });

  // --- Store Actions (Immutable State Mutations) ---

  loadInitialData(): void {
    this._isLoading.set(true);
    this._error.set(null);

    forkJoin({
      tickets: this.ticketApi.getTickets(),
      users: this.ticketApi.getUsers(),
      summary: this.ticketApi.getDashboardSummary(),
    }).subscribe({
      next: ({ tickets, users, summary }) => {
        this._tickets.set(tickets.data);
        this._users.set(users);
        this._dashboardSummary.set(summary);
        this._isLoading.set(false);
      },
      error: (err) => {
        console.error('Failed to load initial data:', err);
        this._error.set('Failed to connect to backend service.');
        this._isLoading.set(false);
      },
    });
  }

  loadTickets(): void {
    this._isLoading.set(true);
    this.ticketApi.getTickets().subscribe({
      next: (res) => {
        this._tickets.set(res.data);
        this._isLoading.set(false);
      },
      error: (err) => {
        this._error.set('Failed to load tickets');
        this._isLoading.set(false);
      },
    });
  }

  loadTicketById(id: string): Observable<TicketDetail> {
    this._isLoading.set(true);
    this._selectedTicket.set(null);

    return this.ticketApi.getTicketById(id).pipe(
      tap((detail) => {
        this._selectedTicket.set(detail);
        this._isLoading.set(false);
      }),
      catchError((err) => {
        this._isLoading.set(false);
        this._error.set('Failed to load ticket details');
        return throwError(() => err);
      })
    );
  }

  createTicket(dto: CreateTicketDto): Observable<Ticket> {
    this._isLoading.set(true);
    return this.ticketApi.createTicket(dto).pipe(
      tap((newTicket) => {
        // Immutable insertion at head of array
        this._tickets.update((list) => [newTicket, ...list]);
        this._isLoading.set(false);
        this.notification.showSuccess(`Ticket ${newTicket.ticketCode} created successfully!`);
      }),
      catchError((err) => {
        this._isLoading.set(false);
        const msg = err?.error?.error || 'Failed to create ticket';
        this.notification.showError(msg);
        return throwError(() => err);
      })
    );
  }

  updateTicket(id: string, dto: UpdateTicketDto): Observable<Ticket> {
    this._isLoading.set(true);
    return this.ticketApi.updateTicket(id, dto).pipe(
      tap((updated) => {
        // Immutable map projection across ticket list
        this._tickets.update((list) => list.map((t) => (t.id === id ? { ...t, ...updated } : t)));
        // If current selected ticket matches, update selectedTicket immutably
        if (this._selectedTicket()?.id === id) {
          this._selectedTicket.update((curr) => (curr ? { ...curr, ...updated } : null));
        }
        this._isLoading.set(false);
        this.notification.showSuccess(`Ticket ${updated.ticketCode} updated!`);
      }),
      catchError((err) => {
        this._isLoading.set(false);
        const msg = err?.error?.error || 'Failed to update ticket';
        this.notification.showError(msg);
        return throwError(() => err);
      })
    );
  }

  deleteTicket(id: string): Observable<any> {
    return this.ticketApi.deleteTicket(id).pipe(
      tap((res) => {
        // Immutable filter removal
        this._tickets.update((list) => list.filter((t) => t.id !== id));
        if (this._selectedTicket()?.id === id) {
          this._selectedTicket.set(null);
        }
        this.notification.showSuccess('Ticket deleted successfully');
      }),
      catchError((err) => {
        this.notification.showError('Failed to delete ticket');
        return throwError(() => err);
      })
    );
  }

  updateTicketStatus(id: string, status: TicketStatus): Observable<any> {
    const actorId = this.findAdminUserId();
    return this.ticketApi.updateTicketStatus(id, status, actorId).pipe(
      tap((res) => {
        // Update tickets list immutably
        this._tickets.update((list) =>
          list.map((t) => (t.id === id ? { ...t, status: res.status, resolvedAt: res.resolvedAt } : t))
        );
        // Update selectedTicket and append activity immutably
        if (this._selectedTicket()?.id === id) {
          this._selectedTicket.update((curr) => {
            if (!curr) return null;
            const updatedActivities = res.activity ? [res.activity, ...curr.activities] : curr.activities;
            return {
              ...curr,
              status: res.status,
              resolvedAt: res.resolvedAt,
              activities: updatedActivities,
            };
          });
        }
        this.notification.showSuccess(`Status changed to ${status}`);
      }),
      catchError((err) => {
        this.notification.showError('Failed to update status');
        return throwError(() => err);
      })
    );
  }

  updateTicketAssignment(id: string, assignedToId: string | null): Observable<any> {
    const actorId = this.findAdminUserId();
    return this.ticketApi.updateTicketAssignment(id, assignedToId, actorId).pipe(
      tap((res) => {
        // Update tickets list immutably
        this._tickets.update((list) =>
          list.map((t) => (t.id === id ? { ...t, assignedTo: res.assignedTo } : t))
        );
        // Update selectedTicket and append activity immutably
        if (this._selectedTicket()?.id === id) {
          this._selectedTicket.update((curr) => {
            if (!curr) return null;
            const updatedActivities = res.activity ? [res.activity, ...curr.activities] : curr.activities;
            return {
              ...curr,
              assignedTo: res.assignedTo,
              activities: updatedActivities,
            };
          });
        }
        this.notification.showSuccess('Ticket assignment updated');
      }),
      catchError((err) => {
        this.notification.showError('Failed to update assignment');
        return throwError(() => err);
      })
    );
  }

  addComment(ticketId: string, content: string): Observable<any> {
    const authorId = this.findAdminUserId();
    return this.ticketApi.addComment(ticketId, content, authorId).pipe(
      tap((comment) => {
        // Append comment and new activity to selectedTicket immutably
        if (this._selectedTicket()?.id === ticketId) {
          this._selectedTicket.update((curr) => {
            if (!curr) return null;
            return {
              ...curr,
              comments: [...curr.comments, comment],
              activities: [
                {
                  id: Math.random().toString(36).substring(2, 9),
                  ticketId,
                  actionType: 'COMMENT_ADDED',
                  fieldChanged: 'comment',
                  oldValue: null,
                  newValue: `Comment posted by ${comment.author?.fullName || 'User'}`,
                  actor: comment.author,
                  createdAt: new Date().toISOString(),
                },
                ...curr.activities,
              ],
            };
          });
        }

        // Increment comment count in tickets list immutably
        this._tickets.update((list) =>
          list.map((t) => (t.id === ticketId ? { ...t, commentCount: (t.commentCount || 0) + 1 } : t))
        );

        this.notification.showSuccess('Comment added to conversation');
      }),
      catchError((err) => {
        this.notification.showError('Failed to post comment');
        return throwError(() => err);
      })
    );
  }

  // Persistent UI Filter Actions
  setFilter(criteria: Partial<TicketFilterCriteria>): void {
    this._filterCriteria.update((curr) => ({ ...curr, ...criteria }));
  }

  resetFilters(): void {
    this._filterCriteria.set(INITIAL_FILTER_CRITERIA);
  }

  // --- Helper Methods ---
  private findAdminUserId(): string | undefined {
    return this._users()[0]?.id;
  }

  private compareTickets(a: Ticket, b: Ticket, field: string, order: 'asc' | 'desc'): number {
    const modifier = order === 'asc' ? 1 : -1;

    switch (field) {
      case 'created_at':
        return (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()) * modifier;
      case 'due_date':
        return (new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()) * modifier;
      case 'title':
        return a.title.localeCompare(b.title) * modifier;
      case 'ticket_code':
        return a.ticketCode.localeCompare(b.ticketCode) * modifier;
      case 'priority': {
        const priorityWeight: Record<string, number> = { Critical: 4, High: 3, Medium: 2, Low: 1 };
        return ((priorityWeight[a.priority] || 0) - (priorityWeight[b.priority] || 0)) * modifier;
      }
      case 'status': {
        const statusWeight: Record<string, number> = { Open: 1, 'In Progress': 2, Resolved: 3, Closed: 4 };
        return ((statusWeight[a.status] || 0) - (statusWeight[b.status] || 0)) * modifier;
      }
      default:
        return 0;
    }
  }
}
