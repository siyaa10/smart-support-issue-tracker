import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { of } from 'rxjs';
import { TicketStore } from './ticket.store';
import { TicketApiService } from '../core/services/ticket-api.service';
import { NotificationService } from '../core/services/notification.service';
import { Ticket } from '../core/models/ticket.model';
import { User } from '../core/models/user.model';

describe('TicketStore (Signals-Based State Management)', () => {
  let store: TicketStore;
  let mockTicketApi: {
  getTickets: ReturnType<typeof vi.fn>;
  getUsers: ReturnType<typeof vi.fn>;
  getDashboardSummary: ReturnType<typeof vi.fn>;
  getTicketById: ReturnType<typeof vi.fn>;
  createTicket: ReturnType<typeof vi.fn>;
  updateTicket: ReturnType<typeof vi.fn>;
  deleteTicket: ReturnType<typeof vi.fn>;
  updateTicketStatus: ReturnType<typeof vi.fn>;
  updateTicketAssignment: ReturnType<typeof vi.fn>;
  addComment: ReturnType<typeof vi.fn>;
};

let mockNotification: {
  showSuccess: ReturnType<typeof vi.fn>;
  showError: ReturnType<typeof vi.fn>;
  showInfo: ReturnType<typeof vi.fn>;
};

  const mockUsers: User[] = [
    { id: 'u1', email: 'sarah@test.com', fullName: 'Sarah Connor', role: 'Lead' },
    { id: 'u2', email: 'alex@test.com', fullName: 'Alex Miller', role: 'Agent' },
  ];

  const mockTickets: Ticket[] = [
    {
      id: 't1',
      ticketCode: 'TCK-1001',
      title: 'Payment Gateway Timeout',
      description: 'Stripe timeout during checkout',
      category: 'Bug Report',
      priority: 'Critical',
      status: 'In Progress',
      reporter: mockUsers[0],
      assignedTo: mockUsers[1],
      dueDate: new Date(Date.now() + 86400000 * 2).toISOString(),
      createdAt: '2026-11-28T10:00:00Z',
      updatedAt: '2026-11-28T10:00:00Z',
    },
    {
      id: 't2',
      ticketCode: 'TCK-1002',
      title: 'Database Replica Lag Spike',
      description: 'Replica lag exceeding 10 minutes',
      category: 'Technical Issue',
      priority: 'High',
      status: 'Open',
      reporter: mockUsers[1],
      assignedTo: mockUsers[0],
      dueDate: new Date(Date.now() - 86400000 * 2).toISOString(), // Overdue!
      createdAt: '2026-11-25T10:00:00Z',
      updatedAt: '2026-11-25T10:00:00Z',
    },
    {
      id: 't3',
      ticketCode: 'TCK-1003',
      title: 'Resolved Historic Bug',
      description: 'Fixed CSV exporter error',
      category: 'Bug Report',
      priority: 'Low',
      status: 'Resolved',
      reporter: mockUsers[0],
      dueDate: new Date(Date.now() - 86400000 * 5).toISOString(), // Past due date, but Resolved!
      createdAt: '2026-11-20T10:00:00Z',
      updatedAt: '2026-11-22T10:00:00Z',
      resolvedAt: '2026-11-22T10:00:00Z',
    },
  ];

  beforeEach(() => {
  mockTicketApi = {
    getTickets: vi.fn(),
    getUsers: vi.fn(),
    getDashboardSummary: vi.fn(),
    getTicketById: vi.fn(),
    createTicket: vi.fn(),
    updateTicket: vi.fn(),
    deleteTicket: vi.fn(),
    updateTicketStatus: vi.fn(),
    updateTicketAssignment: vi.fn(),
    addComment: vi.fn(),
  };

  mockNotification = {
    showSuccess: vi.fn(),
    showError: vi.fn(),
    showInfo: vi.fn(),
  };

  TestBed.configureTestingModule({
    providers: [
      TicketStore,
      { provide: TicketApiService, useValue: mockTicketApi },
      { provide: NotificationService, useValue: mockNotification },
    ],
  });

  store = TestBed.inject(TicketStore);
});
  it('should initialize with empty state and default filters', () => {
    expect(store.tickets().length).toBe(0);
    expect(store.totalTicketsCount()).toBe(0);
    expect(store.filterCriteria().search).toBe('');
    expect(store.filterCriteria().category).toBe('ALL');
    expect(store.filterCriteria().status).toBe('ALL');
    expect(store.filterCriteria().priority).toBe('ALL');
  });

  describe('Computed Signals & Derived State', () => {
    beforeEach(() => {
      // Simulate loaded tickets
      mockTicketApi.getTickets.mockReturnValue(of({ total: mockTickets.length, data: mockTickets }));
      mockTicketApi.getUsers.mockReturnValue(of(mockUsers));
      mockTicketApi.getDashboardSummary.mockReturnValue(
        of({
          totalTickets: 3,
          byStatus: { open: 1, inProgress: 1, resolved: 1, closed: 0 },
          byPriority: { low: 1, medium: 0, high: 1, critical: 1 },
          highPriorityCount: 2,
          overdueCount: 1,
          monthlyResolutionSummary: [],
          recentTickets: [],
        })
      );
      store.loadInitialData();
    });

    it('should derive accurate statusCounts', () => {
      const counts = store.statusCounts();
      expect(counts.open).toBe(1);
      expect(counts.inProgress).toBe(1);
      expect(counts.resolved).toBe(1);
      expect(counts.closed).toBe(0);
    });

    it('should derive accurate priorityCounts', () => {
      const counts = store.priorityCounts();
      expect(counts.critical).toBe(1);
      expect(counts.high).toBe(1);
      expect(counts.low).toBe(1);
      expect(counts.medium).toBe(0);
    });

    it('should identify highPriorityTickets correctly', () => {
      const highPriority = store.highPriorityTickets();
      expect(highPriority.length).toBe(2);
      expect(highPriority.map((t) => t.ticketCode)).toEqual(['TCK-1001', 'TCK-1002']);
    });

    it('should identify overdue tickets while strictly EXCLUDING resolved/closed tickets', () => {
      const overdue = store.overdueTickets();
      expect(overdue.length).toBe(1);
      expect(overdue[0].ticketCode).toBe('TCK-1002');
      // TCK-1003 is past due date, but has status 'Resolved' -> must NOT be counted as overdue
      expect(overdue.find((t) => t.ticketCode === 'TCK-1003')).toBeUndefined();
    });

    it('should filter tickets by text search (matching ticketCode or title)', () => {
      store.setFilter({ search: 'TCK-1001' });
      expect(store.filteredTickets().length).toBe(1);
      expect(store.filteredTickets()[0].ticketCode).toBe('TCK-1001');

      store.setFilter({ search: 'replica' });
      expect(store.filteredTickets().length).toBe(1);
      expect(store.filteredTickets()[0].ticketCode).toBe('TCK-1002');
    });

    it('should filter tickets by category', () => {
      store.setFilter({ category: 'Technical Issue' });
      expect(store.filteredTickets().length).toBe(1);
      expect(store.filteredTickets()[0].category).toBe('Technical Issue');
    });

    it('should compose multiple filters simultaneously', () => {
      store.setFilter({ category: 'Bug Report', priority: 'Critical' });
      expect(store.filteredTickets().length).toBe(1);
      expect(store.filteredTickets()[0].ticketCode).toBe('TCK-1001');

      store.setFilter({ category: 'Bug Report', priority: 'Low' });
      expect(store.filteredTickets().length).toBe(1);
      expect(store.filteredTickets()[0].ticketCode).toBe('TCK-1003');
    });

    it('should persist filter criteria across updates', () => {
      store.setFilter({ category: 'Bug Report', search: 'checkout' });
      expect(store.filterCriteria().category).toBe('Bug Report');
      expect(store.filterCriteria().search).toBe('checkout');
      expect(store.activeFilterCount()).toBe(2);

      store.resetFilters();
      expect(store.filterCriteria().category).toBe('ALL');
      expect(store.filterCriteria().search).toBe('');
      expect(store.activeFilterCount()).toBe(0);
    });
  });

  describe('Immutable State Updates', () => {
    beforeEach(() => {
      mockTicketApi.getTickets.mockReturnValue(of({ total: mockTickets.length, data: mockTickets }));
      mockTicketApi.getUsers.mockReturnValue(of(mockUsers));
      mockTicketApi.getDashboardSummary.mockReturnValue(of({} as any));
      store.loadInitialData();
    });

    it('should immutably insert newly created ticket at head of array', () => {
      const originalTickets = store.tickets();
      const newTicket: Ticket = {
        id: 't4',
        ticketCode: 'TCK-1004',
        title: 'New Integration Ticket',
        description: 'Testing create',
        category: 'Feature Request',
        priority: 'Medium',
        status: 'Open',
        reporter: mockUsers[0],
        dueDate: new Date().toISOString(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      mockTicketApi.createTicket.mockReturnValue(of(newTicket));
      store.createTicket({
        title: newTicket.title,
        description: newTicket.description,
        category: newTicket.category,
        priority: newTicket.priority,
        dueDate: newTicket.dueDate,
      }).subscribe();

      const updatedTickets = store.tickets();
      expect(updatedTickets.length).toBe(4);
      expect(updatedTickets[0].ticketCode).toBe('TCK-1004');
      // Assert reference inequality (Immutability guarantee)
      expect(updatedTickets).not.toBe(originalTickets);
    });

    it('should immutably update ticket status across collection', () => {
      const originalTickets = store.tickets();
      mockTicketApi.updateTicketStatus.mockReturnValue(
        of({ id: 't1', status: 'Resolved', resolvedAt: new Date().toISOString() })
      );

      store.updateTicketStatus('t1', 'Resolved').subscribe();

      const updatedTickets = store.tickets();
      const updatedItem = updatedTickets.find((t) => t.id === 't1');
      expect(updatedItem?.status).toBe('Resolved');
      expect(updatedTickets).not.toBe(originalTickets);
    });

    it('should immutably delete ticket from collection', () => {
      const originalTickets = store.tickets();
      mockTicketApi.deleteTicket.mockReturnValue(of({ success: true, deletedId: 't2' }));

      store.deleteTicket('t2').subscribe();

      const updatedTickets = store.tickets();
      expect(updatedTickets.length).toBe(2);
      expect(updatedTickets.find((t) => t.id === 't2')).toBeUndefined();
      expect(updatedTickets).not.toBe(originalTickets);
    });
  });
});
