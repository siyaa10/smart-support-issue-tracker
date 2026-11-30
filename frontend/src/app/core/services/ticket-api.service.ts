import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  Ticket,
  TicketDetail,
  CreateTicketDto,
  UpdateTicketDto,
  TicketFilterCriteria,
  TicketStatus,
} from '../models/ticket.model';
import { User } from '../models/user.model';
import { TicketComment } from '../models/comment.model';
import { DashboardSummary } from '../models/dashboard.model';

@Injectable({ providedIn: 'root' })
export class TicketApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = 'http://127.0.0.1:3000/api';

  getUsers(): Observable<User[]> {
    return this.http.get<User[]>(`${this.baseUrl}/users`);
  }

  getDashboardSummary(): Observable<DashboardSummary> {
    return this.http.get<DashboardSummary>(`${this.baseUrl}/dashboard/summary`);
  }

  getTickets(criteria?: Partial<TicketFilterCriteria>): Observable<{ total: number; data: Ticket[] }> {
    let params = new HttpParams();

    if (criteria) {
      if (criteria.search) params = params.set('search', criteria.search);
      if (criteria.category && criteria.category !== 'ALL') params = params.set('category', criteria.category);
      if (criteria.status && criteria.status !== 'ALL') params = params.set('status', criteria.status);
      if (criteria.priority && criteria.priority !== 'ALL') params = params.set('priority', criteria.priority);
      if (criteria.assignedToId && criteria.assignedToId !== 'ALL') params = params.set('assignedToId', criteria.assignedToId);
      if (criteria.dateFrom) params = params.set('dateFrom', criteria.dateFrom);
      if (criteria.dateTo) params = params.set('dateTo', criteria.dateTo);
      if (criteria.sortBy) params = params.set('sortBy', criteria.sortBy);
      if (criteria.sortOrder) params = params.set('sortOrder', criteria.sortOrder);
    }

    return this.http.get<{ total: number; data: Ticket[] }>(`${this.baseUrl}/tickets`, { params });
  }

  getTicketById(id: string): Observable<TicketDetail> {
    return this.http.get<TicketDetail>(`${this.baseUrl}/tickets/${id}`);
  }

  createTicket(dto: CreateTicketDto): Observable<Ticket> {
    return this.http.post<Ticket>(`${this.baseUrl}/tickets`, dto);
  }

  updateTicket(id: string, dto: UpdateTicketDto): Observable<Ticket> {
    return this.http.put<Ticket>(`${this.baseUrl}/tickets/${id}`, dto);
  }

  deleteTicket(id: string): Observable<{ success: boolean; deletedId: string }> {
    return this.http.delete<{ success: boolean; deletedId: string }>(`${this.baseUrl}/tickets/${id}`);
  }

  updateTicketStatus(id: string, status: TicketStatus, actorId?: string): Observable<any> {
    return this.http.patch(`${this.baseUrl}/tickets/${id}/status`, { status, actorId });
  }

  updateTicketAssignment(id: string, assignedToId: string | null, actorId?: string): Observable<any> {
    return this.http.patch(`${this.baseUrl}/tickets/${id}/assignment`, { assignedToId, actorId });
  }

  addComment(ticketId: string, content: string, authorId?: string): Observable<TicketComment> {
    return this.http.post<TicketComment>(`${this.baseUrl}/tickets/${ticketId}/comments`, { content, authorId });
  }
}
