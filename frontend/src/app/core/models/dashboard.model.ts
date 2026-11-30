import { Ticket } from './ticket.model';

export interface MonthlyResolutionItem {
  month: string;
  created: number;
  resolved: number;
  avgResolutionHours: number;
}

export interface DashboardSummary {
  totalTickets: number;
  byStatus: {
    open: number;
    inProgress: number;
    resolved: number;
    closed: number;
  };
  byPriority: {
    low: number;
    medium: number;
    high: number;
    critical: number;
  };
  highPriorityCount: number;
  overdueCount: number;
  monthlyResolutionSummary: MonthlyResolutionItem[];
  recentTickets: Partial<Ticket>[];
}
