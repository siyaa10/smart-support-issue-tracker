import {
  Component,
  ChangeDetectionStrategy,
  inject,
  OnInit,
  signal,
  computed,
} from '@angular/core';
import { RouterModule, Router, ActivatedRoute } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { TicketStore } from '../../../state/ticket.store';
import { AiAssistantService } from '../../../core/services/ai-assistant.service';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';
import { PriorityBadgeComponent } from '../../../shared/components/priority-badge.component';
import { LoadingSkeletonComponent } from '../../../shared/components/loading-skeleton.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state.component';
import { ConfirmationModalComponent } from '../../../shared/components/confirmation-modal.component';
import { TicketStatus } from '../../../core/models/ticket.model';

@Component({
  selector: 'app-ticket-detail',
  standalone: true,
  imports: [
    RouterModule,
    ReactiveFormsModule,
    StatusBadgeComponent,
    PriorityBadgeComponent,
    LoadingSkeletonComponent,
    EmptyStateComponent,
    ConfirmationModalComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="detail-page">
      <!-- Back -->
      <a routerLink="/tickets" class="back-link">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
          <line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>
        </svg>
        Back to Tickets
      </a>

      @if (store.isLoading()) {
        <div class="loading-layout">
          <app-loading-skeleton height="200px" />
          <div class="detail-columns">
            <app-loading-skeleton height="400px" />
            <app-loading-skeleton height="400px" />
          </div>
        </div>
      } @else if (!store.selectedTicket()) {
        <app-empty-state icon="error" title="Ticket not found" message="This ticket does not exist or has been deleted." />
      } @else {
        @let ticket = store.selectedTicket()!;

        <!-- Ticket Header Card -->
        <div class="ticket-header-card">
          <div class="ticket-header-top">
            <div class="ticket-meta-left">
              <span class="ticket-code-lg">{{ ticket.ticketCode }}</span>
              <span class="ticket-category-pill">{{ ticket.category }}</span>
            </div>
            <div class="ticket-actions-top">
              <a [routerLink]="['/tickets', ticket.id, 'edit']" class="btn-edit">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/>
                  <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
                </svg>
                Edit Ticket
              </a>
              <button class="btn-delete" (click)="showDeleteModal.set(true)">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/>
                  <path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/>
                </svg>
                Delete
              </button>
            </div>
          </div>

          <h1 class="ticket-title">{{ ticket.title }}</h1>

          <div class="ticket-badges">
            <app-status-badge [status]="ticket.status" />
            <app-priority-badge [priority]="ticket.priority" />
            @if (isOverdue()) {
              <span class="overdue-badge">⚠ Overdue</span>
            }
          </div>

          <p class="ticket-description">{{ ticket.description }}</p>
        </div>

        <!-- Two-Column Layout -->
        <div class="detail-columns">
          <!-- Left Column: Comments + AI -->
          <div class="detail-left">

            <!-- AI Solution Recommender -->
            <div class="ai-solution-panel">
              <div class="ai-panel-header">
                <div class="ai-icon-lg">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
                  </svg>
                </div>
                <div>
                  <span class="ai-title">AI Solution Recommender</span>
                  <span class="ai-subtitle">Get intelligent troubleshooting steps powered by AI</span>
                </div>
              </div>

              @if (aiService.solutionState().status === 'idle') {
                <button class="btn-ai-solution" (click)="getAiSolution()">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
                  </svg>
                  Get AI Solution
                </button>
              }

              @if (aiService.solutionState().status === 'loading') {
                <div class="ai-loading">
                  <div class="ai-spinner-lg"></div>
                  <span>Analyzing ticket and generating solution...</span>
                </div>
              }

              @if (aiService.solutionState().status === 'success') {
                @let sol = aiService.solutionState().data!;
                <div class="ai-solution-result">
                  <div class="ai-result-header">
                    <span class="ai-source-badge">
                      {{ sol.source === 'gemini' ? '✦ Gemini AI' : '⚡ Smart Fallback' }}
                    </span>
                    <button class="btn-refresh-ai" (click)="getAiSolution()">↻ Regenerate</button>
                  </div>
                  <div class="solution-steps">
                    <h4 class="steps-title">Troubleshooting Steps</h4>
                    <ol class="steps-list">
                      @for (step of sol.troubleshootingSteps; track $index) {
                        <li class="step-item">{{ step }}</li>
                      }
                    </ol>
                  </div>
                  @if (sol.suggestedResolution) {
                    <div class="resolution-box">
                      <span class="resolution-label">Suggested Resolution</span>
                      <p class="resolution-text">{{ sol.suggestedResolution }}</p>
                    </div>
                  }
                </div>
              }

              @if (aiService.solutionState().status === 'error') {
                <div class="ai-error">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/>
                  </svg>
                  {{ aiService.solutionState().error }}
                  <button class="btn-retry-ai" (click)="getAiSolution()">Retry</button>
                </div>
              }
            </div>

            <!-- Comments Section -->
            <div class="comments-card">
              <h3 class="card-title">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/>
                </svg>
                Conversation
                <span class="comment-count-badge">{{ ticket.comments?.length ?? 0 }}</span>
              </h3>

              @if (!ticket.comments || ticket.comments.length === 0) {
                <div class="no-comments">No comments yet. Start the conversation!</div>
              } @else {
                <div class="comments-list">
                  @for (comment of ticket.comments; track comment.id) {
                    <div class="comment-item">
                      <div class="comment-avatar">{{ getInitials(comment.author?.fullName) }}</div>
                      <div class="comment-body">
                        <div class="comment-header">
                          <span class="comment-author">{{ comment.author?.fullName ?? 'Unknown' }}</span>
                          <span class="comment-time">{{ formatRelative(comment.createdAt) }}</span>
                        </div>
                        <p class="comment-content">{{ comment.content }}</p>
                      </div>
                    </div>
                  }
                </div>
              }

              <!-- Add Comment Form -->
              <div class="comment-form-wrap">
                <div class="comment-input-avatar">
                  {{ getInitials(store.users()[0]?.fullName) }}
                </div>
                <form [formGroup]="commentForm" (ngSubmit)="submitComment()" class="comment-form">
                  <textarea
                    class="comment-textarea"
                    formControlName="content"
                    placeholder="Add a comment..."
                    rows="3"
                    (keydown.ctrl.enter)="submitComment()"
                  ></textarea>
                  <div class="comment-form-footer">
                    <span class="comment-hint">Ctrl+Enter to submit</span>
                    <button
                      type="submit"
                      class="btn-comment"
                      [disabled]="commentForm.invalid || isPostingComment()"
                    >
                      @if (isPostingComment()) { Posting... } @else { Post Comment }
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>

          <!-- Right Column: Metadata + Status + Activity -->
          <div class="detail-right">

            <!-- Ticket Metadata -->
            <div class="meta-card">
              <h3 class="card-title">Ticket Details</h3>

              <div class="meta-row">
                <span class="meta-label">Status</span>
                <select class="status-select" [value]="ticket.status" (change)="changeStatus($event)">
                  <option value="Open">Open</option>
                  <option value="In Progress">In Progress</option>
                  <option value="Resolved">Resolved</option>
                  <option value="Closed">Closed</option>
                </select>
              </div>

              <div class="meta-row">
                <span class="meta-label">Assignee</span>
                <select class="assignee-select" [value]="ticket.assignedTo?.id ?? ''" (change)="changeAssignment($event)">
                  <option value="">Unassigned</option>
                  @for (user of store.users(); track user.id) {
                    <option [value]="user.id">{{ user.fullName }}</option>
                  }
                </select>
              </div>

              <div class="meta-divider"></div>

              <div class="meta-row">
                <span class="meta-label">Reporter</span>
                <span class="meta-value">{{ ticket.reporter?.fullName ?? '—' }}</span>
              </div>

              <div class="meta-row">
                <span class="meta-label">Priority</span>
                <app-priority-badge [priority]="ticket.priority" />
              </div>

              <div class="meta-row">
                <span class="meta-label">Category</span>
                <span class="meta-value">{{ ticket.category }}</span>
              </div>

              <div class="meta-divider"></div>

              <div class="meta-row">
                <span class="meta-label">Created</span>
                <span class="meta-value">{{ formatDate(ticket.createdAt) }}</span>
              </div>

              <div class="meta-row">
                <span class="meta-label">Updated</span>
                <span class="meta-value">{{ formatDate(ticket.updatedAt) }}</span>
              </div>

              <div class="meta-row">
                <span class="meta-label">Due Date</span>
                <span class="meta-value" [class.meta-overdue]="isOverdue()">
                  {{ formatDate(ticket.dueDate) }}
                  @if (isOverdue()) { <span class="overdue-tag">Overdue</span> }
                </span>
              </div>

              @if (ticket.resolvedAt) {
                <div class="meta-row">
                  <span class="meta-label">Resolved</span>
                  <span class="meta-value meta-resolved">{{ formatDate(ticket.resolvedAt) }}</span>
                </div>
              }
            </div>

            <!-- Activity Timeline -->
            <div class="activity-card">
              <h3 class="card-title">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
                </svg>
                Activity Timeline
              </h3>

              @if (!ticket.activities || ticket.activities.length === 0) {
                <div class="no-activity">No activity recorded yet.</div>
              } @else {
                <div class="timeline">
                  @for (activity of ticket.activities; track activity.id) {
                    <div class="timeline-item">
                      <div class="timeline-icon" [class]="getActivityIconClass(activity.actionType)">
                        @switch (activity.actionType) {
                          @case ('CREATED') {
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                              <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
                            </svg>
                          }
                          @case ('STATUS_CHANGED') {
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                              <polyline points="20 6 9 17 4 12"/>
                            </svg>
                          }
                          @case ('ASSIGNMENT_CHANGED') {
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                              <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/>
                            </svg>
                          }
                          @case ('COMMENT_ADDED') {
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                              <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/>
                            </svg>
                          }
                          @default {
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                              <circle cx="12" cy="12" r="10"/>
                            </svg>
                          }
                        }
                      </div>
                      <div class="timeline-content">
                        <div class="timeline-actor">{{ activity.actor?.fullName ?? 'System' }}</div>
                        <div class="timeline-action">{{ formatActivityAction(activity) }}</div>
                        <div class="timeline-time">{{ formatRelative(activity.createdAt) }}</div>
                      </div>
                    </div>
                  }
                </div>
              }
            </div>
          </div>
        </div>
      }
    </div>

    <!-- Delete Confirmation -->
    @if (showDeleteModal()) {
      <app-confirmation-modal
        title="Delete Ticket"
        [message]="'Are you sure you want to permanently delete this ticket? This action cannot be undone.'"
        confirmLabel="Delete"
        confirmVariant="danger"
        (confirm)="executeDelete()"
        (cancel)="showDeleteModal.set(false)"
      />
    }
  `,
  styles: [`
    .detail-page { max-width: 1200px; }

    .back-link {
      display: inline-flex; align-items: center; gap: 0.4rem; color: #64748b;
      font-size: 0.84rem; font-weight: 500; text-decoration: none; margin-bottom: 1.25rem;
      transition: color 0.15s;
      &:hover { color: #4f46e5; }
    }

    .loading-layout { display: flex; flex-direction: column; gap: 1rem; }
    .detail-columns { display: grid; grid-template-columns: 1fr 360px; gap: 1.25rem; margin-top: 1.25rem; }
    @media (max-width: 1024px) { .detail-columns { grid-template-columns: 1fr; } }

    /* Header Card */
    .ticket-header-card {
      background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 1.5rem; margin-bottom: 0;
    }
    .ticket-header-top { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 0.75rem; }
    .ticket-meta-left { display: flex; align-items: center; gap: 0.65rem; }
    .ticket-code-lg { font-family: monospace; font-weight: 800; color: #4f46e5; font-size: 0.95rem; }
    .ticket-category-pill {
      display: inline-block; padding: 0.2rem 0.65rem; background: #f1f5f9;
      border-radius: 9999px; font-size: 0.72rem; color: #475569; font-weight: 600;
    }
    .ticket-actions-top { display: flex; gap: 0.5rem; }
    .btn-edit {
      display: inline-flex; align-items: center; gap: 0.4rem; padding: 0.5rem 1rem;
      background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; font-size: 0.8rem;
      font-weight: 600; color: #475569; text-decoration: none; cursor: pointer; transition: all 0.15s;
      &:hover { border-color: #4f46e5; color: #4f46e5; background: #eff6ff; }
    }
    .btn-delete {
      display: inline-flex; align-items: center; gap: 0.4rem; padding: 0.5rem 1rem;
      background: #fff5f5; border: 1px solid #fca5a5; border-radius: 8px; font-size: 0.8rem;
      font-weight: 600; color: #ef4444; cursor: pointer; transition: all 0.15s;
      &:hover { background: #fef2f2; }
    }
    .ticket-title { font-size: 1.5rem; font-weight: 800; color: #0f172a; margin: 0 0 0.75rem; letter-spacing: -0.025em; line-height: 1.3; }
    .ticket-badges { display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.85rem; flex-wrap: wrap; }
    .overdue-badge {
      display: inline-flex; align-items: center; padding: 0.25rem 0.65rem; background: #fef2f2;
      border: 1px solid #fca5a5; border-radius: 9999px; font-size: 0.72rem; font-weight: 700; color: #dc2626;
    }
    .ticket-description { font-size: 0.9rem; color: #374151; line-height: 1.65; margin: 0; white-space: pre-wrap; }

    /* Columns */
    .detail-left { display: flex; flex-direction: column; gap: 1.25rem; }
    .detail-right { display: flex; flex-direction: column; gap: 1.25rem; }

    .card-title {
      font-size: 0.9rem; font-weight: 700; color: #0f172a; margin: 0 0 1rem;
      display: flex; align-items: center; gap: 0.4rem;
    }
    .comment-count-badge {
      display: inline-flex; align-items: center; justify-content: center;
      width: 20px; height: 20px; background: #4f46e5; color: #fff;
      border-radius: 50%; font-size: 0.7rem; font-weight: 700;
    }

    /* AI Solution Panel */
    .ai-solution-panel {
      background: linear-gradient(135deg, #faf5ff 0%, #eff6ff 100%);
      border: 1px solid #c4b5fd; border-radius: 14px; padding: 1.25rem;
    }
    .ai-panel-header { display: flex; align-items: center; gap: 0.75rem; margin-bottom: 1rem; }
    .ai-icon-lg {
      width: 42px; height: 42px; background: #4f46e5; border-radius: 10px;
      display: flex; align-items: center; justify-content: center; color: #fff; flex-shrink: 0;
    }
    .ai-title { font-size: 0.9rem; font-weight: 700; color: #3730a3; display: block; }
    .ai-subtitle { font-size: 0.75rem; color: #6d28d9; }
    .btn-ai-solution {
      display: inline-flex; align-items: center; gap: 0.5rem; padding: 0.6rem 1.1rem;
      background: #4f46e5; color: #fff; border: none; border-radius: 8px; font-size: 0.84rem;
      font-weight: 600; cursor: pointer; transition: background 0.15s;
      &:hover { background: #4338ca; }
    }
    .ai-loading { display: flex; align-items: center; gap: 0.75rem; color: #6d28d9; font-size: 0.84rem; }
    .ai-spinner-lg {
      width: 20px; height: 20px; border: 2px solid #c4b5fd; border-top-color: #4f46e5;
      border-radius: 50%; animation: spin 0.7s linear infinite; flex-shrink: 0;
    }
    @keyframes spin { to { transform: rotate(360deg); } }
    .ai-solution-result { background: #fff; border-radius: 10px; padding: 1rem; border: 1px solid #c4b5fd; }
    .ai-result-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.75rem; }
    .ai-source-badge {
      display: inline-flex; padding: 0.2rem 0.65rem; background: #4f46e5; color: #fff;
      border-radius: 9999px; font-size: 0.7rem; font-weight: 700;
    }
    .btn-refresh-ai {
      font-size: 0.75rem; color: #6d28d9; background: none; border: none; cursor: pointer;
      font-weight: 600; padding: 0.2rem 0.5rem; border-radius: 6px;
      &:hover { background: #f3e8ff; }
    }
    .steps-title { font-size: 0.84rem; font-weight: 700; color: #0f172a; margin: 0 0 0.5rem; }
    .steps-list { margin: 0; padding-left: 1.25rem; }
    .step-item { font-size: 0.84rem; color: #374151; line-height: 1.6; margin-bottom: 0.4rem; }
    .resolution-box {
      margin-top: 0.85rem; padding: 0.85rem; background: #f0fdf4; border: 1px solid #86efac;
      border-radius: 8px;
    }
    .resolution-label { font-size: 0.72rem; font-weight: 700; color: #15803d; text-transform: uppercase; letter-spacing: 0.04em; }
    .resolution-text { font-size: 0.84rem; color: #166534; margin: 0.3rem 0 0; line-height: 1.5; }
    .ai-error {
      display: flex; align-items: center; gap: 0.5rem; padding: 0.65rem 0.85rem;
      background: #fef2f2; border: 1px solid #fca5a5; border-radius: 8px;
      color: #dc2626; font-size: 0.8rem;
    }
    .btn-retry-ai {
      margin-left: auto; font-size: 0.75rem; padding: 0.2rem 0.6rem; background: #fff;
      border: 1px solid #fca5a5; border-radius: 6px; color: #dc2626; cursor: pointer;
    }

    /* Comments */
    .comments-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 1.25rem; }
    .no-comments { font-size: 0.84rem; color: #94a3b8; text-align: center; padding: 1rem; }
    .comments-list { display: flex; flex-direction: column; gap: 1rem; margin-bottom: 1.25rem; }
    .comment-item { display: flex; gap: 0.75rem; }
    .comment-avatar {
      width: 34px; height: 34px; border-radius: 50%; background: #4f46e5; color: #fff;
      display: flex; align-items: center; justify-content: center; font-size: 0.72rem; font-weight: 700; flex-shrink: 0;
    }
    .comment-body { flex: 1; }
    .comment-header { display: flex; align-items: baseline; gap: 0.5rem; margin-bottom: 0.3rem; }
    .comment-author { font-size: 0.84rem; font-weight: 700; color: #0f172a; }
    .comment-time { font-size: 0.72rem; color: #94a3b8; }
    .comment-content { font-size: 0.84rem; color: #374151; line-height: 1.55; margin: 0; }

    .comment-form-wrap { display: flex; gap: 0.75rem; padding-top: 1rem; border-top: 1px solid #f1f5f9; }
    .comment-input-avatar {
      width: 34px; height: 34px; border-radius: 50%; background: #10b981; color: #fff;
      display: flex; align-items: center; justify-content: center; font-size: 0.72rem; font-weight: 700; flex-shrink: 0;
    }
    .comment-form { flex: 1; }
    .comment-textarea {
      width: 100%; border: 1px solid #e2e8f0; border-radius: 8px; padding: 0.65rem 0.875rem;
      font-size: 0.84rem; color: #0f172a; resize: vertical; outline: none; font-family: inherit;
      transition: border-color 0.15s;
      box-sizing: border-box;
      &:focus { border-color: #4f46e5; }
    }
    .comment-form-footer { display: flex; justify-content: space-between; align-items: center; margin-top: 0.5rem; }
    .comment-hint { font-size: 0.72rem; color: #94a3b8; }
    .btn-comment {
      padding: 0.45rem 1rem; background: #4f46e5; color: #fff; border: none; border-radius: 8px;
      font-size: 0.8rem; font-weight: 600; cursor: pointer; transition: background 0.15s;
      &:hover:not(:disabled) { background: #4338ca; }
      &:disabled { opacity: 0.6; cursor: not-allowed; }
    }

    /* Metadata Card */
    .meta-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 1.25rem; }
    .meta-row { display: flex; align-items: center; justify-content: space-between; padding: 0.5rem 0; }
    .meta-label { font-size: 0.775rem; font-weight: 600; color: #64748b; }
    .meta-value { font-size: 0.84rem; color: #0f172a; font-weight: 500; }
    .meta-overdue { color: #dc2626; }
    .meta-resolved { color: #10b981; }
    .overdue-tag {
      display: inline-block; margin-left: 0.3rem; padding: 0.1rem 0.4rem; background: #fef2f2;
      border-radius: 4px; font-size: 0.65rem; font-weight: 700; color: #dc2626;
    }
    .meta-divider { height: 1px; background: #f1f5f9; margin: 0.25rem 0; }
    .status-select, .assignee-select {
      border: 1px solid #e2e8f0; border-radius: 8px; padding: 0.3rem 0.6rem;
      font-size: 0.8rem; color: #0f172a; background: #f8fafc; outline: none; cursor: pointer;
      transition: border-color 0.15s;
      &:focus { border-color: #4f46e5; }
    }

    /* Activity Timeline */
    .activity-card { background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 1.25rem; }
    .no-activity { font-size: 0.84rem; color: #94a3b8; }
    .timeline { display: flex; flex-direction: column; gap: 0; }
    .timeline-item { display: flex; gap: 0.65rem; padding: 0.6rem 0; position: relative; }
    .timeline-item:not(:last-child)::after {
      content: ''; position: absolute; left: 13px; top: 34px; bottom: -4px;
      width: 1px; background: #e2e8f0;
    }
    .timeline-icon {
      width: 28px; height: 28px; border-radius: 50%; display: flex; align-items: center;
      justify-content: center; flex-shrink: 0; z-index: 1;
    }
    .icon-created { background: #eff6ff; color: #3b82f6; }
    .icon-status { background: #f0fdf4; color: #22c55e; }
    .icon-assignment { background: #faf5ff; color: #a855f7; }
    .icon-comment { background: #fff7ed; color: #f97316; }
    .icon-default { background: #f1f5f9; color: #64748b; }
    .timeline-content { flex: 1; padding-top: 0.1rem; }
    .timeline-actor { font-size: 0.8rem; font-weight: 700; color: #0f172a; }
    .timeline-action { font-size: 0.775rem; color: #475569; margin: 0.1rem 0; line-height: 1.4; }
    .timeline-time { font-size: 0.7rem; color: #94a3b8; }
  `],
})
export class TicketDetailComponent implements OnInit {
  readonly store = inject(TicketStore);
  readonly aiService = inject(AiAssistantService);
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly showDeleteModal = signal(false);
  readonly isPostingComment = signal(false);

  commentForm!: FormGroup;

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) { this.router.navigate(['/tickets']); return; }

    this.store.loadTicketById(id).subscribe({
      error: () => this.router.navigate(['/tickets']),
    });

    this.commentForm = this.fb.group({
      content: ['', [Validators.required, Validators.minLength(1)]],
    });

    this.aiService.resetSolution();
  }

  isOverdue(): boolean {
    const ticket = this.store.selectedTicket();
    if (!ticket) return false;
    return (
      new Date(ticket.dueDate).getTime() < Date.now() &&
      ticket.status !== 'Resolved' &&
      ticket.status !== 'Closed'
    );
  }

  getAiSolution(): void {
    const ticket = this.store.selectedTicket();
    if (!ticket) return;
    this.aiService.suggestSolution(ticket.title, ticket.description, ticket.category).subscribe();
  }

  changeStatus(event: Event): void {
    const ticket = this.store.selectedTicket();
    if (!ticket) return;
    const newStatus = (event.target as HTMLSelectElement).value as TicketStatus;
    this.store.updateTicketStatus(ticket.id, newStatus).subscribe();
  }

  changeAssignment(event: Event): void {
    const ticket = this.store.selectedTicket();
    if (!ticket) return;
    const userId = (event.target as HTMLSelectElement).value || null;
    this.store.updateTicketAssignment(ticket.id, userId).subscribe();
  }

  submitComment(): void {
    if (this.commentForm.invalid) return;
    const ticket = this.store.selectedTicket();
    if (!ticket) return;

    this.isPostingComment.set(true);
    const content = this.commentForm.get('content')!.value;

    this.store.addComment(ticket.id, content).subscribe({
      next: () => {
        this.commentForm.reset();
        this.isPostingComment.set(false);
      },
      error: () => this.isPostingComment.set(false),
    });
  }

  executeDelete(): void {
    const ticket = this.store.selectedTicket();
    if (!ticket) return;
    this.store.deleteTicket(ticket.id).subscribe({
      next: () => this.router.navigate(['/tickets']),
      error: () => this.showDeleteModal.set(false),
    });
  }

  getInitials(name?: string): string {
    if (!name) return '?';
    const parts = name.trim().split(' ');
    return parts.map((p) => p[0]?.toUpperCase() ?? '').slice(0, 2).join('');
  }

  getActivityIconClass(type: string): string {
    switch (type) {
      case 'CREATED': return 'timeline-icon icon-created';
      case 'STATUS_CHANGED': return 'timeline-icon icon-status';
      case 'ASSIGNMENT_CHANGED': return 'timeline-icon icon-assignment';
      case 'COMMENT_ADDED': return 'timeline-icon icon-comment';
      default: return 'timeline-icon icon-default';
    }
  }

  formatActivityAction(activity: any): string {
    switch (activity.actionType) {
      case 'CREATED': return 'created this ticket';
      case 'STATUS_CHANGED':
        return `changed status from "${activity.oldValue ?? '?'}" → "${activity.newValue ?? '?'}"`;
      case 'ASSIGNMENT_CHANGED':
        return `changed assignee from "${activity.oldValue ?? 'Unassigned'}" → "${activity.newValue ?? 'Unassigned'}"`;
      case 'COMMENT_ADDED': return 'added a comment';
      default: return activity.newValue ?? 'performed an action';
    }
  }

  formatDate(dateStr?: string | null): string {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric',
    });
  }

  formatRelative(dateStr?: string | null): string {
    if (!dateStr) return '';
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    return `${days}d ago`;
  }
}
