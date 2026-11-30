import {
  Component,
  ChangeDetectionStrategy,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { RouterModule, Router, ActivatedRoute } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators, AbstractControl } from '@angular/forms';
import { TicketStore } from '../../../state/ticket.store';
import { AiAssistantService } from '../../../core/services/ai-assistant.service';
import { LoadingSkeletonComponent } from '../../../shared/components/loading-skeleton.component';
import { TicketCategory, TicketPriority } from '../../../core/models/ticket.model';

@Component({
  selector: 'app-ticket-form',
  standalone: true,
  imports: [DecimalPipe, RouterModule, ReactiveFormsModule, LoadingSkeletonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="form-page">
      <div class="form-container">
        <!-- Header -->
        <div class="form-header">
          <a routerLink="/tickets" class="back-link">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
              <line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>
            </svg>
            Back to Tickets
          </a>
          <div class="form-title-wrap">
            <h1 class="form-title">{{ isEditMode() ? 'Edit Ticket' : 'Create New Ticket' }}</h1>
            <p class="form-subtitle">
              {{ isEditMode() ? 'Update ticket information and status.' : 'Fill in the details to create a new support ticket.' }}
            </p>
          </div>
        </div>

        @if (store.isLoading() && isEditMode()) {
          <div class="form-loading">
            <app-loading-skeleton height="400px" />
          </div>
        } @else {
          <form [formGroup]="form" (ngSubmit)="onSubmit()" class="ticket-form" novalidate>
            <!-- AI Smart Suggest Panel -->
            <div class="ai-panel">
              <div class="ai-panel-header">
                <div class="ai-icon-wrap">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
                  </svg>
                </div>
                <div>
                  <span class="ai-panel-title">AI Smart Suggest</span>
                  <span class="ai-panel-subtitle">Auto-categorize and prioritize using AI analysis</span>
                </div>
              </div>

              <button
                type="button"
                class="ai-suggest-btn"
                [disabled]="!canRunAI() || aiService.analysisState().status === 'loading'"
                (click)="runAiSuggest()"
              >
                @if (aiService.analysisState().status === 'loading') {
                  <span class="ai-spinner"></span>
                  Analyzing...
                } @else {
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
                  </svg>
                  Smart Suggest Category & Priority
                }
              </button>

              @if (!canRunAI()) {
                <p class="ai-hint">Enter a title and description to enable AI suggestions.</p>
              }

              @if (aiService.analysisState().status === 'success') {
                <div class="ai-result">
                  <div class="ai-result-header">
                    <span class="ai-source-badge">
                      {{ aiService.analysisState().data?.source === 'gemini' ? '✦ Gemini AI' : '⚡ Smart Fallback' }}
                    </span>
                    <span class="ai-confidence">{{ (aiService.analysisState().data?.confidence ?? 0) | number:'1.0-0' }}% confidence</span>
                  </div>
                  <p class="ai-summary">{{ aiService.analysisState().data?.summary }}</p>
                  <div class="ai-suggestions">
                    <div class="ai-suggestion-chip">
                      <span class="chip-label">Category</span>
                      <span class="chip-val">{{ aiService.analysisState().data?.suggestedCategory }}</span>
                    </div>
                    <div class="ai-suggestion-chip">
                      <span class="chip-label">Priority</span>
                      <span class="chip-val chip-priority">{{ aiService.analysisState().data?.suggestedPriority }}</span>
                    </div>
                  </div>
                  <button type="button" class="ai-apply-btn" (click)="applyAiSuggestions()">
                    Apply Suggestions to Form
                  </button>
                </div>
              }

              @if (aiService.analysisState().status === 'error') {
                <div class="ai-error">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/>
                  </svg>
                  {{ aiService.analysisState().error }}
                </div>
              }
            </div>

            <!-- Form Fields -->
            <div class="form-body">
              <div class="form-section">
                <h3 class="section-title">Ticket Details</h3>

                <!-- Title -->
                <div class="form-group">
                  <label class="form-label">Title <span class="required">*</span></label>
                  <input
                    type="text"
                    class="form-control"
                    [class.is-invalid]="isInvalid('title')"
                    formControlName="title"
                    placeholder="Brief descriptive title of the issue..."
                  />
                  @if (isInvalid('title')) {
                    <span class="error-msg">
                      @if (form.get('title')?.errors?.['required']) { Title is required. }
                      @else if (form.get('title')?.errors?.['minlength']) { Minimum 5 characters required. }
                    </span>
                  }
                </div>

                <!-- Description -->
                <div class="form-group">
                  <label class="form-label">Description <span class="required">*</span></label>
                  <textarea
                    class="form-control form-textarea"
                    [class.is-invalid]="isInvalid('description')"
                    formControlName="description"
                    placeholder="Provide detailed information about the issue, steps to reproduce, expected vs actual behaviour..."
                    rows="5"
                  ></textarea>
                  @if (isInvalid('description')) {
                    <span class="error-msg">
                      @if (form.get('description')?.errors?.['required']) { Description is required. }
                      @else if (form.get('description')?.errors?.['minlength']) { Minimum 10 characters required. }
                    </span>
                  }
                </div>
              </div>

              <div class="form-section">
                <h3 class="section-title">Classification</h3>
                <div class="form-row-2">
                  <!-- Category -->
                  <div class="form-group">
                    <label class="form-label">Category <span class="required">*</span></label>
                    <select class="form-control form-select" [class.is-invalid]="isInvalid('category')" formControlName="category">
                      <option value="">Select category...</option>
                      <option value="Technical Issue">Technical Issue</option>
                      <option value="Bug Report">Bug Report</option>
                      <option value="Feature Request">Feature Request</option>
                      <option value="Account Issue">Account Issue</option>
                      <option value="General Support">General Support</option>
                    </select>
                    @if (isInvalid('category')) {
                      <span class="error-msg">Category is required.</span>
                    }
                  </div>

                  <!-- Priority -->
                  <div class="form-group">
                    <label class="form-label">Priority <span class="required">*</span></label>
                    <select class="form-control form-select" [class.is-invalid]="isInvalid('priority')" formControlName="priority">
                      <option value="">Select priority...</option>
                      <option value="Low">Low</option>
                      <option value="Medium">Medium</option>
                      <option value="High">High</option>
                      <option value="Critical">Critical</option>
                    </select>
                    @if (isInvalid('priority')) {
                      <span class="error-msg">Priority is required.</span>
                    }
                  </div>
                </div>
              </div>

              <div class="form-section">
                <h3 class="section-title">Assignment & Scheduling</h3>
                <div class="form-row-2">
                  <!-- Assigned To -->
                  <div class="form-group">
                    <label class="form-label">Assign To</label>
                    <select class="form-control form-select" formControlName="assignedToId">
                      <option value="">Unassigned</option>
                      @for (user of store.users(); track user.id) {
                        <option [value]="user.id">{{ user.fullName }} ({{ user.role }})</option>
                      }
                    </select>
                  </div>

                  <!-- Due Date -->
                  <div class="form-group">
                    <label class="form-label">Due Date <span class="required">*</span></label>
                    <input
                      type="date"
                      class="form-control"
                      [class.is-invalid]="isInvalid('dueDate')"
                      formControlName="dueDate"
                      [min]="today"
                    />
                    @if (isInvalid('dueDate')) {
                      <span class="error-msg">
                        @if (form.get('dueDate')?.errors?.['required']) { Due date is required. }
                        @else if (form.get('dueDate')?.errors?.['pastDate']) { Due date must be today or in the future. }
                      </span>
                    }
                  </div>
                </div>
              </div>
            </div>

            <!-- Form Actions -->
            <div class="form-actions">
              <a routerLink="/tickets" class="btn-cancel">Cancel</a>
              <button
                type="submit"
                class="btn-submit"
                [disabled]="form.invalid || isSubmitting()"
              >
                @if (isSubmitting()) {
                  <span class="btn-spinner"></span>
                  {{ isEditMode() ? 'Saving...' : 'Creating...' }}
                } @else {
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
                    <polyline points="20 6 9 17 4 12"/>
                  </svg>
                  {{ isEditMode() ? 'Save Changes' : 'Create Ticket' }}
                }
              </button>
            </div>
          </form>
        }
      </div>
    </div>
  `,
  styles: [`
    .form-page { max-width: 800px; margin: 0 auto; }

    .form-header { margin-bottom: 1.5rem; }
    .back-link {
      display: inline-flex; align-items: center; gap: 0.4rem; color: #64748b;
      font-size: 0.84rem; font-weight: 500; text-decoration: none; margin-bottom: 1rem;
      transition: color 0.15s;
      &:hover { color: #4f46e5; }
    }
    .form-title { font-size: 1.75rem; font-weight: 800; color: #0f172a; margin: 0 0 0.25rem; letter-spacing: -0.025em; }
    .form-subtitle { font-size: 0.875rem; color: #64748b; margin: 0; }
    .form-loading { margin-top: 1rem; border-radius: 14px; overflow: hidden; }

    .ticket-form { display: flex; flex-direction: column; gap: 1.25rem; }

    /* AI Panel */
    .ai-panel {
      background: linear-gradient(135deg, #faf5ff 0%, #eff6ff 100%);
      border: 1px solid #c4b5fd; border-radius: 14px; padding: 1.25rem;
    }
    .ai-panel-header { display: flex; align-items: center; gap: 0.75rem; margin-bottom: 1rem; }
    .ai-icon-wrap {
      width: 38px; height: 38px; border-radius: 10px; background: #4f46e5;
      display: flex; align-items: center; justify-content: center; color: #fff; flex-shrink: 0;
    }
    .ai-panel-title { font-size: 0.95rem; font-weight: 700; color: #3730a3; display: block; }
    .ai-panel-subtitle { font-size: 0.75rem; color: #6d28d9; }

    .ai-suggest-btn {
      display: inline-flex; align-items: center; gap: 0.5rem; padding: 0.6rem 1.1rem;
      background: #4f46e5; color: #fff; border: none; border-radius: 8px; font-size: 0.84rem;
      font-weight: 600; cursor: pointer; transition: all 0.15s;
      &:hover:not(:disabled) { background: #4338ca; }
      &:disabled { opacity: 0.6; cursor: not-allowed; }
    }
    .ai-spinner {
      width: 14px; height: 14px; border: 2px solid rgba(255,255,255,0.3);
      border-top-color: #fff; border-radius: 50%; animation: spin 0.7s linear infinite;
    }
    @keyframes spin { to { transform: rotate(360deg); } }

    .ai-hint { font-size: 0.775rem; color: #6d28d9; margin: 0.5rem 0 0; }

    .ai-result { margin-top: 0.85rem; background: #fff; border-radius: 10px; padding: 1rem; border: 1px solid #c4b5fd; }
    .ai-result-header { display: flex; align-items: center; gap: 0.75rem; margin-bottom: 0.5rem; }
    .ai-source-badge {
      display: inline-flex; align-items: center; padding: 0.2rem 0.65rem;
      background: #4f46e5; color: #fff; border-radius: 9999px; font-size: 0.7rem; font-weight: 700;
    }
    .ai-confidence { font-size: 0.75rem; color: #64748b; }
    .ai-summary { font-size: 0.84rem; color: #374151; margin: 0 0 0.75rem; line-height: 1.5; }
    .ai-suggestions { display: flex; gap: 0.65rem; flex-wrap: wrap; margin-bottom: 0.75rem; }
    .ai-suggestion-chip {
      display: flex; flex-direction: column; padding: 0.4rem 0.75rem; background: #f1f5f9;
      border-radius: 8px; border: 1px solid #e2e8f0;
    }
    .chip-label { font-size: 0.65rem; font-weight: 700; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.04em; }
    .chip-val { font-size: 0.84rem; font-weight: 700; color: #0f172a; }
    .chip-priority { color: #ef4444; }
    .ai-apply-btn {
      padding: 0.4rem 0.9rem; background: #f0fdf4; border: 1px solid #86efac;
      color: #16a34a; border-radius: 8px; font-size: 0.8rem; font-weight: 700; cursor: pointer;
      transition: all 0.15s;
      &:hover { background: #dcfce7; }
    }
    .ai-error {
      display: flex; align-items: center; gap: 0.4rem; margin-top: 0.75rem;
      padding: 0.6rem 0.85rem; background: #fef2f2; border: 1px solid #fca5a5;
      border-radius: 8px; color: #dc2626; font-size: 0.8rem;
    }

    /* Form sections */
    .form-body { display: flex; flex-direction: column; gap: 1rem; }
    .form-section {
      background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 1.25rem;
    }
    .section-title { font-size: 0.875rem; font-weight: 700; color: #0f172a; margin: 0 0 1rem; }

    .form-row-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }
    @media (max-width: 600px) { .form-row-2 { grid-template-columns: 1fr; } }

    .form-group { display: flex; flex-direction: column; gap: 0.35rem; }
    .form-label { font-size: 0.84rem; font-weight: 600; color: #374151; }
    .required { color: #ef4444; }
    .form-control {
      height: 42px; border: 1px solid #e2e8f0; border-radius: 8px; padding: 0 0.875rem;
      font-size: 0.875rem; color: #0f172a; background: #fff; outline: none;
      transition: border-color 0.15s, box-shadow 0.15s;
      &:focus { border-color: #4f46e5; box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.1); }
      &.is-invalid { border-color: #ef4444; }
    }
    .form-textarea { height: auto; resize: vertical; padding: 0.65rem 0.875rem; }
    .form-select { cursor: pointer; }
    .error-msg { font-size: 0.775rem; color: #ef4444; font-weight: 500; }

    /* Actions */
    .form-actions {
      display: flex; justify-content: flex-end; gap: 0.75rem; padding-top: 0.5rem;
    }
    .btn-cancel {
      padding: 0.65rem 1.5rem; border: 1px solid #e2e8f0; border-radius: 8px; font-size: 0.875rem;
      font-weight: 600; color: #475569; background: #fff; text-decoration: none; cursor: pointer;
      transition: all 0.15s;
      &:hover { border-color: #94a3b8; background: #f8fafc; }
    }
    .btn-submit {
      display: inline-flex; align-items: center; gap: 0.5rem; padding: 0.65rem 1.5rem;
      background: #4f46e5; color: #fff; border: none; border-radius: 8px; font-size: 0.875rem;
      font-weight: 600; cursor: pointer; transition: background 0.15s;
      &:hover:not(:disabled) { background: #4338ca; }
      &:disabled { opacity: 0.6; cursor: not-allowed; }
    }
    .btn-spinner {
      width: 14px; height: 14px; border: 2px solid rgba(255,255,255,0.3);
      border-top-color: #fff; border-radius: 50%; animation: spin 0.7s linear infinite;
    }
  `],
})
export class TicketFormComponent implements OnInit {
  readonly store = inject(TicketStore);
  readonly aiService = inject(AiAssistantService);
  private readonly fb = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly isEditMode = signal(false);
  readonly isSubmitting = signal(false);
  readonly editTicketId = signal<string | null>(null);
  readonly today = new Date().toISOString().split('T')[0];

  form!: FormGroup;

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    this.isEditMode.set(!!id);
    this.editTicketId.set(id);

    this.form = this.fb.group({
      title: ['', [Validators.required, Validators.minLength(5)]],
      description: ['', [Validators.required, Validators.minLength(10)]],
      category: ['', Validators.required],
      priority: ['', Validators.required],
      assignedToId: [''],
      dueDate: ['', [Validators.required, this.futureDateValidator]],
    });

    if (id) {
      this.store.loadTicketById(id).subscribe({
        next: (ticket) => {
          this.form.patchValue({
            title: ticket.title,
            description: ticket.description,
            category: ticket.category,
            priority: ticket.priority,
            assignedToId: ticket.assignedTo?.id ?? '',
            dueDate: ticket.dueDate?.split('T')[0] ?? '',
          });
        },
        error: () => this.router.navigate(['/tickets']),
      });
    }

    this.aiService.resetAnalysis();
  }

  futureDateValidator(control: AbstractControl): { [key: string]: boolean } | null {
    if (!control.value) return null;
    const selected = new Date(control.value).setHours(0, 0, 0, 0);
    const today = new Date().setHours(0, 0, 0, 0);
    return selected < today ? { pastDate: true } : null;
  }

  canRunAI(): boolean {
    const title = this.form.get('title')?.value?.trim() ?? '';
    const description = this.form.get('description')?.value?.trim() ?? '';
    return title.length >= 5 && description.length >= 10;
  }

  runAiSuggest(): void {
    if (!this.canRunAI()) return;
    const title = this.form.get('title')!.value;
    const description = this.form.get('description')!.value;
    this.aiService.analyzeTicket(title, description).subscribe();
  }

  applyAiSuggestions(): void {
    const data = this.aiService.analysisState().data;
    if (!data) return;
    this.form.patchValue({
      category: data.suggestedCategory,
      priority: data.suggestedPriority,
    });
  }

  isInvalid(field: string): boolean {
    const ctrl = this.form.get(field);
    return !!(ctrl && ctrl.invalid && (ctrl.dirty || ctrl.touched));
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.isSubmitting.set(true);
    const v = this.form.value;
    const dto = {
      title: v.title,
      description: v.description,
      category: v.category as TicketCategory,
      priority: v.priority as TicketPriority,
      assignedToId: v.assignedToId || null,
      dueDate: v.dueDate,
      reporterId: this.store.users()[0]?.id,
    };

    if (this.isEditMode()) {
      const id = this.editTicketId()!;
      this.store.updateTicket(id, dto).subscribe({
        next: () => {
          this.isSubmitting.set(false);
          this.router.navigate(['/tickets', id]);
        },
        error: () => this.isSubmitting.set(false),
      });
    } else {
      this.store.createTicket(dto).subscribe({
        next: (ticket) => {
          this.isSubmitting.set(false);
          this.router.navigate(['/tickets', ticket.id]);
        },
        error: () => this.isSubmitting.set(false),
      });
    }
  }
}
