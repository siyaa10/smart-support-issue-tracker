import {
  Component,
  ChangeDetectionStrategy,
  inject,
  OnInit,
  computed,
} from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { RouterModule } from '@angular/router';
import { TicketStore } from '../../state/ticket.store';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';
import { PriorityBadgeComponent } from '../../shared/components/priority-badge.component';
import { LoadingSkeletonComponent } from '../../shared/components/loading-skeleton.component';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { DashboardSummary, MonthlyResolutionItem } from '../../core/models/dashboard.model';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [DecimalPipe, RouterModule, StatusBadgeComponent, PriorityBadgeComponent, LoadingSkeletonComponent, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="dashboard-page">
      <div class="page-header">
        <div>
          <h1 class="page-title">Dashboard</h1>
          <p class="page-subtitle">Real-time overview of your support operations</p>
        </div>
        <a routerLink="/tickets/new" class="btn-primary">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
          </svg>
          New Ticket
        </a>
      </div>

      @if (store.isLoading()) {
        <div class="kpi-grid">
          @for (i of [1,2,3,4,5,6]; track i) {
            <div class="kpi-skeleton"><app-loading-skeleton height="100px" /></div>
          }
        </div>
      } @else {
        <!-- KPI Cards -->
        <div class="kpi-grid">
          <div class="kpi-card kpi-total">
            <div class="kpi-icon-wrap kpi-icon-total">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/>
                <line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>
              </svg>
            </div>
            <div class="kpi-content">
              <span class="kpi-value">{{ store.totalTicketsCount() }}</span>
              <span class="kpi-label">Total Tickets</span>
            </div>
          </div>

          <div class="kpi-card kpi-open">
            <div class="kpi-icon-wrap kpi-icon-open">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
              </svg>
            </div>
            <div class="kpi-content">
              <span class="kpi-value">{{ store.statusCounts().open }}</span>
              <span class="kpi-label">Open</span>
            </div>
          </div>

          <div class="kpi-card kpi-progress">
            <div class="kpi-icon-wrap kpi-icon-progress">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
              </svg>
            </div>
            <div class="kpi-content">
              <span class="kpi-value">{{ store.statusCounts().inProgress }}</span>
              <span class="kpi-label">In Progress</span>
            </div>
          </div>

          <div class="kpi-card kpi-resolved">
            <div class="kpi-icon-wrap kpi-icon-resolved">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="20 6 9 17 4 12"/>
              </svg>
            </div>
            <div class="kpi-content">
              <span class="kpi-value">{{ store.statusCounts().resolved }}</span>
              <span class="kpi-label">Resolved</span>
            </div>
          </div>

          <div class="kpi-card kpi-alert" [class.kpi-alert-active]="store.highPriorityTickets().length > 0">
            <div class="kpi-icon-wrap kpi-icon-high">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/>
                <line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
              </svg>
            </div>
            <div class="kpi-content">
              <span class="kpi-value">{{ store.highPriorityTickets().length }}</span>
              <span class="kpi-label">High Priority</span>
            </div>
          </div>

          <div class="kpi-card kpi-overdue" [class.kpi-overdue-active]="store.overdueTickets().length > 0">
            <div class="kpi-icon-wrap kpi-icon-overdue">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/>
                <line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
              </svg>
            </div>
            <div class="kpi-content">
              <span class="kpi-value">{{ store.overdueTickets().length }}</span>
              <span class="kpi-label">Overdue</span>
            </div>
          </div>
        </div>

        <!-- Charts Row -->
        <div class="charts-row">
          <!-- Status Donut Chart -->
          <div class="chart-card">
            <div class="chart-header">
              <h3 class="chart-title">Status Breakdown</h3>
              <span class="chart-subtitle">Current distribution</span>
            </div>
            <div class="donut-container">
              <svg viewBox="0 0 200 200" class="donut-svg">
                @for (segment of donutSegments(); track segment.label) {
                  <circle
                    [attr.r]="donutRadius"
                    cx="100" cy="100"
                    fill="transparent"
                    [attr.stroke]="segment.color"
                    stroke-width="32"
                    [attr.stroke-dasharray]="segment.dasharray"
                    [attr.stroke-dashoffset]="segment.offset"
                    class="donut-ring"
                  />
                }
                <text x="100" y="96" text-anchor="middle" class="donut-center-value">{{ store.totalTicketsCount() }}</text>
                <text x="100" y="114" text-anchor="middle" class="donut-center-label">tickets</text>
              </svg>
              <div class="donut-legend">
                @for (item of donutLegend(); track item.label) {
                  <div class="legend-item">
                    <span class="legend-dot" [style.background]="item.color"></span>
                    <span class="legend-label">{{ item.label }}</span>
                    <span class="legend-count">{{ item.count }}</span>
                  </div>
                }
              </div>
            </div>
          </div>

          <!-- Priority Bar Chart -->
          <div class="chart-card">
            <div class="chart-header">
              <h3 class="chart-title">Priority Distribution</h3>
              <span class="chart-subtitle">Active tickets by priority</span>
            </div>
            <div class="bar-chart">
              @for (bar of priorityBars(); track bar.label) {
                <div class="bar-item">
                  <div class="bar-label-row">
                    <span class="bar-label">{{ bar.label }}</span>
                    <span class="bar-count">{{ bar.count }}</span>
                  </div>
                  <div class="bar-track">
                    <div class="bar-fill" [style.width.%]="bar.pct" [style.background]="bar.color"></div>
                  </div>
                </div>
              }
            </div>
          </div>

          <!-- Monthly Resolution Summary -->
          <div class="chart-card chart-card-wide">
            <div class="chart-header">
              <h3 class="chart-title">Monthly Resolution Summary</h3>
              <span class="chart-subtitle">Ticket trends over time</span>
            </div>
            @if (store.dashboardSummary()?.monthlyResolutionSummary?.length) {
              <div class="monthly-grid">
                @for (m of store.dashboardSummary()!.monthlyResolutionSummary; track m.month) {
                  <div class="monthly-card">
                    <div class="monthly-month">{{ m.month }}</div>
                    <div class="monthly-row">
                      <span class="monthly-dot dot-blue"></span>
                      <span class="monthly-key">Created</span>
                      <span class="monthly-val">{{ m.created }}</span>
                    </div>
                    <div class="monthly-row">
                      <span class="monthly-dot dot-green"></span>
                      <span class="monthly-key">Resolved</span>
                      <span class="monthly-val">{{ m.resolved }}</span>
                    </div>
                    <div class="monthly-row">
                      <span class="monthly-dot dot-purple"></span>
                      <span class="monthly-key">Avg hrs</span>
                      <span class="monthly-val">{{ m.avgResolutionHours | number:'1.0-1' }}</span>
                    </div>
                    <!-- Mini graphical bar -->
                    <div class="monthly-mini-bars">
                      <div class="mini-bar-wrap" title="Created: {{ m.created }}">
                        <div class="mini-bar mini-bar-created" [style.height.px]="barH(m.created, maxCreated())"></div>
                      </div>
                      <div class="mini-bar-wrap" title="Resolved: {{ m.resolved }}">
                        <div class="mini-bar mini-bar-resolved" [style.height.px]="barH(m.resolved, maxCreated())"></div>
                      </div>
                    </div>
                  </div>
                }
              </div>
            } @else {
              <app-empty-state
                icon="chart"
                title="No monthly data yet"
                message="Data will appear as tickets are created."
              />
            }
          </div>
        </div>

        <!-- Recent Tickets -->
        <div class="section-card">
          <div class="section-header">
            <h3 class="section-title">Recent Activity</h3>
            <a routerLink="/tickets" class="section-link">View all tickets →</a>
          </div>
          @if (store.recentTickets().length === 0) {
            <app-empty-state title="No tickets yet" message="Create your first support ticket." />
          } @else {
            <div class="recent-table-wrap">
              <table class="recent-table">
                <thead>
                  <tr>
                    <th>Ticket</th>
                    <th>Title</th>
                    <th>Status</th>
                    <th>Priority</th>
                    <th>Assignee</th>
                    <th>Updated</th>
                  </tr>
                </thead>
                <tbody>
                  @for (ticket of store.recentTickets(); track ticket.id) {
                    <tr class="recent-row" [routerLink]="['/tickets', ticket.id]">
                      <td><span class="ticket-code">{{ ticket.ticketCode }}</span></td>
                      <td class="ticket-title-cell">{{ ticket.title }}</td>
                      <td><app-status-badge [status]="ticket.status" /></td>
                      <td><app-priority-badge [priority]="ticket.priority" /></td>
                      <td class="assignee-cell">
                        {{ ticket.assignedTo?.fullName || '—' }}
                      </td>
                      <td class="date-cell">{{ formatRelative(ticket.updatedAt) }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    .dashboard-page { max-width: 1400px; }

    .page-header {
      display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 1.75rem;
    }
    .page-title {
      font-size: 1.75rem; font-weight: 800; color: #0f172a; margin: 0 0 0.25rem; letter-spacing: -0.025em;
    }
    .page-subtitle { font-size: 0.875rem; color: #64748b; margin: 0; }

    .btn-primary {
      display: inline-flex; align-items: center; gap: 0.5rem; padding: 0.6rem 1.25rem;
      background: #4f46e5; color: #fff; border: none; border-radius: 8px; font-size: 0.875rem;
      font-weight: 600; cursor: pointer; text-decoration: none; transition: background 0.15s;
      white-space: nowrap;
      &:hover { background: #4338ca; }
    }

    .kpi-grid {
      display: grid; grid-template-columns: repeat(6, 1fr); gap: 1rem; margin-bottom: 1.5rem;
    }
    @media (max-width: 1200px) { .kpi-grid { grid-template-columns: repeat(3, 1fr); } }
    @media (max-width: 640px) { .kpi-grid { grid-template-columns: repeat(2, 1fr); } }

    .kpi-card {
      background: #fff; border-radius: 12px; padding: 1.1rem 1rem;
      border: 1px solid #e2e8f0; display: flex; align-items: center; gap: 0.875rem;
      transition: box-shadow 0.15s, transform 0.15s;
      &:hover { box-shadow: 0 4px 16px rgba(0,0,0,0.08); transform: translateY(-1px); }
    }
    .kpi-icon-wrap {
      width: 44px; height: 44px; border-radius: 10px; display: flex;
      align-items: center; justify-content: center; flex-shrink: 0;
    }
    .kpi-icon-total { background: #eff6ff; color: #3b82f6; }
    .kpi-icon-open { background: #fff7ed; color: #f97316; }
    .kpi-icon-progress { background: #f0fdf4; color: #22c55e; }
    .kpi-icon-resolved { background: #f0fdf4; color: #10b981; }
    .kpi-icon-high { background: #fef2f2; color: #ef4444; }
    .kpi-icon-overdue { background: #fef2f2; color: #dc2626; }
    .kpi-content { display: flex; flex-direction: column; }
    .kpi-value { font-size: 1.75rem; font-weight: 800; color: #0f172a; line-height: 1; }
    .kpi-label { font-size: 0.75rem; color: #64748b; font-weight: 600; margin-top: 0.2rem; text-transform: uppercase; letter-spacing: 0.03em; }

    .kpi-alert-active { border-color: #fca5a5; background: #fff5f5; }
    .kpi-alert-active .kpi-value { color: #ef4444; }
    .kpi-overdue-active { border-color: #fca5a5; background: #fff5f5; }
    .kpi-overdue-active .kpi-value { color: #dc2626; }
    .kpi-skeleton { border-radius: 12px; overflow: hidden; }

    .charts-row {
      display: grid; grid-template-columns: 1fr 1fr 1.6fr; gap: 1.25rem; margin-bottom: 1.5rem;
    }
    @media (max-width: 1100px) { .charts-row { grid-template-columns: 1fr 1fr; } }
    @media (max-width: 700px) { .charts-row { grid-template-columns: 1fr; } }

    .chart-card {
      background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 1.25rem;
    }
    .chart-card-wide { }
    .chart-header { margin-bottom: 1rem; }
    .chart-title { font-size: 0.95rem; font-weight: 700; color: #0f172a; margin: 0 0 0.2rem; }
    .chart-subtitle { font-size: 0.75rem; color: #94a3b8; }

    /* Donut */
    .donut-container { display: flex; align-items: center; gap: 1rem; }
    .donut-svg { width: 140px; height: 140px; transform: rotate(-90deg); flex-shrink: 0; }
    .donut-ring { transition: stroke-dasharray 0.6s ease; }
    .donut-center-value { fill: #0f172a; font-size: 24px; font-weight: 800; transform: rotate(90deg); transform-origin: 100px 100px; }
    .donut-center-label { fill: #94a3b8; font-size: 11px; transform: rotate(90deg); transform-origin: 100px 100px; }
    .donut-legend { display: flex; flex-direction: column; gap: 0.5rem; }
    .legend-item { display: flex; align-items: center; gap: 0.4rem; font-size: 0.775rem; }
    .legend-dot { width: 10px; height: 10px; border-radius: 3px; flex-shrink: 0; }
    .legend-label { color: #475569; flex: 1; }
    .legend-count { font-weight: 700; color: #0f172a; }

    /* Bar chart */
    .bar-chart { display: flex; flex-direction: column; gap: 0.85rem; }
    .bar-item {}
    .bar-label-row { display: flex; justify-content: space-between; margin-bottom: 0.3rem; }
    .bar-label { font-size: 0.8rem; color: #475569; font-weight: 500; }
    .bar-count { font-size: 0.8rem; font-weight: 700; color: #0f172a; }
    .bar-track { background: #f1f5f9; border-radius: 9999px; height: 10px; overflow: hidden; }
    .bar-fill { height: 100%; border-radius: 9999px; transition: width 0.6s ease; min-width: 4px; }

    /* Monthly */
    .monthly-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 0.75rem; }
    @media (max-width: 900px) { .monthly-grid { grid-template-columns: repeat(2, 1fr); } }
    .monthly-card {
      background: #f8fafc; border-radius: 10px; padding: 0.85rem; border: 1px solid #e2e8f0;
    }
    .monthly-month { font-size: 0.8rem; font-weight: 700; color: #0f172a; margin-bottom: 0.5rem; }
    .monthly-row { display: flex; align-items: center; gap: 0.4rem; font-size: 0.74rem; margin-bottom: 0.2rem; }
    .monthly-dot { width: 7px; height: 7px; border-radius: 50%; flex-shrink: 0; }
    .dot-blue { background: #3b82f6; }
    .dot-green { background: #22c55e; }
    .dot-purple { background: #a855f7; }
    .monthly-key { flex: 1; color: #64748b; }
    .monthly-val { font-weight: 700; color: #0f172a; }
    .monthly-mini-bars {
      display: flex; gap: 0.3rem; align-items: flex-end; height: 36px; margin-top: 0.6rem;
    }
    .mini-bar-wrap { flex: 1; display: flex; align-items: flex-end; }
    .mini-bar { width: 100%; border-radius: 3px 3px 0 0; min-height: 3px; transition: height 0.4s ease; }
    .mini-bar-created { background: #3b82f6; }
    .mini-bar-resolved { background: #22c55e; }

    /* Recent table */
    .section-card {
      background: #fff; border: 1px solid #e2e8f0; border-radius: 14px; padding: 1.25rem;
    }
    .section-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem; }
    .section-title { font-size: 0.95rem; font-weight: 700; color: #0f172a; margin: 0; }
    .section-link { font-size: 0.8rem; color: #4f46e5; font-weight: 600; text-decoration: none; &:hover { text-decoration: underline; } }

    .recent-table-wrap { overflow-x: auto; }
    .recent-table { width: 100%; border-collapse: collapse; font-size: 0.84rem; }
    .recent-table th {
      text-align: left; padding: 0.5rem 0.75rem; font-size: 0.72rem; font-weight: 700;
      color: #64748b; text-transform: uppercase; letter-spacing: 0.04em;
      border-bottom: 1px solid #f1f5f9; white-space: nowrap;
    }
    .recent-table td { padding: 0.75rem; border-bottom: 1px solid #f8fafc; vertical-align: middle; }
    .recent-row {
      cursor: pointer; transition: background 0.1s;
      &:hover { background: #f8fafc; }
      &:last-child td { border-bottom: none; }
    }
    .ticket-code { font-family: monospace; font-weight: 700; color: #4f46e5; font-size: 0.8rem; }
    .ticket-title-cell { max-width: 220px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: #0f172a; font-weight: 500; }
    .assignee-cell { color: #475569; }
    .date-cell { color: #94a3b8; white-space: nowrap; }
  `],
})
export class DashboardComponent implements OnInit {
  readonly store = inject(TicketStore);

  readonly donutRadius = 68;
  readonly donutCircumference = 2 * Math.PI * 68; // ≈427.26

  readonly donutSegments = computed(() => {
    const counts = this.store.statusCounts();
    const total = this.store.totalTicketsCount() || 1;
    const colors = ['#4f46e5', '#f59e0b', '#10b981', '#94a3b8'];
    const labels = ['Open', 'In Progress', 'Resolved', 'Closed'];
    const values = [counts.open, counts.inProgress, counts.resolved, counts.closed];

    let cumulativeOffset = 0;
    return values.map((val, i) => {
      const pct = val / total;
      const dasharray = `${pct * this.donutCircumference} ${this.donutCircumference}`;
      const offset = -cumulativeOffset;
      cumulativeOffset += pct * this.donutCircumference;
      return { label: labels[i], color: colors[i], dasharray, offset: offset.toString() };
    });
  });

  readonly donutLegend = computed(() => {
    const counts = this.store.statusCounts();
    return [
      { label: 'Open', color: '#4f46e5', count: counts.open },
      { label: 'In Progress', color: '#f59e0b', count: counts.inProgress },
      { label: 'Resolved', color: '#10b981', count: counts.resolved },
      { label: 'Closed', color: '#94a3b8', count: counts.closed },
    ];
  });

  readonly priorityBars = computed(() => {
    const counts = this.store.priorityCounts();
    const max = Math.max(counts.low, counts.medium, counts.high, counts.critical, 1);
    return [
      { label: 'Critical', count: counts.critical, pct: (counts.critical / max) * 100, color: '#dc2626' },
      { label: 'High', count: counts.high, pct: (counts.high / max) * 100, color: '#f97316' },
      { label: 'Medium', count: counts.medium, pct: (counts.medium / max) * 100, color: '#f59e0b' },
      { label: 'Low', count: counts.low, pct: (counts.low / max) * 100, color: '#10b981' },
    ];
  });

  readonly maxCreated = computed(() => {
    const metrics = this.store.dashboardSummary()?.monthlyResolutionSummary ?? [];
    return Math.max(...metrics.map((m) => m.created), 1);
  });

  ngOnInit(): void {}

  barH(val: number, max: number): number {
    return Math.max(3, (val / max) * 32);
  }

  formatRelative(dateStr: string): string {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    return `${days}d ago`;
  }
}
