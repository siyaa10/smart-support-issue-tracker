import { User } from './user.model';

export type ActivityActionType =
  | 'CREATED'
  | 'STATUS_CHANGED'
  | 'ASSIGNMENT_CHANGED'
  | 'PRIORITY_CHANGED'
  | 'COMMENT_ADDED'
  | 'DETAILS_UPDATED';

export interface TicketActivity {
  id: string;
  ticketId: string;
  actionType: ActivityActionType;
  fieldChanged?: string | null;
  oldValue?: string | null;
  newValue?: string | null;
  actor?: User | null;
  createdAt: string;
}
