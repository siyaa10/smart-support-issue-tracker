import { User } from './user.model';

export interface TicketComment {
  id: string;
  ticketId: string;
  content: string;
  author: User;
  createdAt: string;
}
