import { User } from './user.model';
import { TicketComment } from './comment.model';
import { TicketActivity } from './activity.model';

export type TicketCategory =
  | 'Technical Issue'
  | 'Bug Report'
  | 'Feature Request'
  | 'Account Issue'
  | 'General Support';

export type TicketPriority = 'Low' | 'Medium' | 'High' | 'Critical';

export type TicketStatus = 'Open' | 'In Progress' | 'Resolved' | 'Closed';

export interface Ticket {
  id: string;
  ticketCode: string;
  title: string;
  description: string;
  category: TicketCategory;
  priority: TicketPriority;
  status: TicketStatus;
  reporter: User;
  assignedTo?: User | null;
  dueDate: string;
  createdAt: string;
  updatedAt: string;
  resolvedAt?: string | null;
  commentCount?: number;
}

export interface TicketDetail extends Ticket {
  comments: TicketComment[];
  activities: TicketActivity[];
}

export interface CreateTicketDto {
  title: string;
  description: string;
  category: TicketCategory;
  priority: TicketPriority;
  assignedToId?: string | null;
  dueDate: string;
  reporterId?: string;
}

export interface UpdateTicketDto {
  title?: string;
  description?: string;
  category?: TicketCategory;
  priority?: TicketPriority;
  status?: TicketStatus;
  assignedToId?: string | null;
  dueDate?: string;
  actorId?: string;
}

export interface TicketFilterCriteria {
  search: string;
  category: TicketCategory | 'ALL';
  status: TicketStatus | 'ALL';
  priority: TicketPriority | 'ALL';
  assignedToId: string | 'ALL';
  dateFrom: string | null;
  dateTo: string | null;
  sortBy: 'created_at' | 'due_date' | 'title' | 'status' | 'priority' | 'ticket_code';
  sortOrder: 'asc' | 'desc';
}

export const INITIAL_FILTER_CRITERIA: TicketFilterCriteria = {
  search: '',
  category: 'ALL',
  status: 'ALL',
  priority: 'ALL',
  assignedToId: 'ALL',
  dateFrom: null,
  dateTo: null,
  sortBy: 'created_at',
  sortOrder: 'desc',
};
