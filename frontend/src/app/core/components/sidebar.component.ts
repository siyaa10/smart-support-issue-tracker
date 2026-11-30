import { Component, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <aside class="sidebar">
      <div class="sidebar-brand">
        <div class="brand-icon">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
            <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
          </svg>
        </div>
        <div class="brand-text">
          <span class="brand-name">SmartTrack</span>
          <span class="brand-badge">AI SaaS</span>
        </div>
      </div>

      <nav class="sidebar-nav">
        <div class="nav-section-title">MAIN NAVIGATION</div>

        <a routerLink="/dashboard" routerLinkActive="active" class="nav-link">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <rect x="3" y="3" width="7" height="9" rx="1" />
            <rect x="14" y="3" width="7" height="5" rx="1" />
            <rect x="14" y="12" width="7" height="9" rx="1" />
            <rect x="3" y="16" width="7" height="5" rx="1" />
          </svg>
          <span>Dashboard</span>
        </a>

        <a routerLink="/tickets" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }" class="nav-link">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
            <polyline points="14 2 14 8 20 8" />
            <line x1="16" y1="13" x2="8" y2="13" />
            <line x1="16" y1="17" x2="8" y2="17" />
            <line x1="10" y1="9" x2="8" y2="9" />
          </svg>
          <span>Support Tickets</span>
        </a>

        <a routerLink="/tickets/new" routerLinkActive="active" class="nav-link">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="16" />
            <line x1="8" y1="12" x2="16" y2="12" />
          </svg>
          <span>Create Ticket</span>
        </a>
      </nav>

      <div class="sidebar-footer">
        <div class="system-status">
          <span class="status-indicator-dot"></span>
          <div class="status-meta">
            <span class="status-title">PostgreSQL Persistent</span>
            <span class="status-sub">Gemini AI Ready</span>
          </div>
        </div>
      </div>
    </aside>
  `,
  styles: [`
    .sidebar {
      width: 260px;
      background: #0f172a;
      border-right: 1px solid #1e293b;
      display: flex;
      flex-direction: column;
      flex-shrink: 0;
      min-height: 100vh;
      color: #f8fafc;
    }
    .sidebar-brand {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      padding: 1.5rem 1.25rem;
      border-bottom: 1px solid #1e293b;
    }
    .brand-icon {
      width: 36px;
      height: 36px;
      background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%);
      border-radius: 8px;
      display: flex;
      align-items: center;
      justify-content: center;
      color: #ffffff;
      box-shadow: 0 4px 6px -1px rgba(79, 70, 229, 0.3);
    }
    .brand-text {
      display: flex;
      flex-direction: column;
    }
    .brand-name {
      font-size: 1.1rem;
      font-weight: 700;
      letter-spacing: -0.025em;
      color: #ffffff;
    }
    .brand-badge {
      font-size: 0.65rem;
      font-weight: 600;
      color: #a5b4fc;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }
    .sidebar-nav {
      flex: 1;
      padding: 1.5rem 0.85rem;
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
    }
    .nav-section-title {
      font-size: 0.675rem;
      font-weight: 700;
      color: #64748b;
      letter-spacing: 0.05em;
      padding: 0.5rem 0.75rem;
      margin-bottom: 0.25rem;
    }
    .nav-link {
      display: flex;
      align-items: center;
      gap: 0.75rem;
      padding: 0.65rem 0.85rem;
      color: #94a3b8;
      border-radius: 8px;
      font-size: 0.875rem;
      font-weight: 500;
      transition: all 0.15s ease-in-out;
      text-decoration: none;

      &:hover {
        color: #ffffff;
        background: rgba(255, 255, 255, 0.05);
      }

      &.active {
        color: #ffffff;
        background: #4f46e5;
        font-weight: 600;
        box-shadow: 0 4px 10px rgba(79, 70, 229, 0.35);
      }
    }
    .sidebar-footer {
      padding: 1rem 1.25rem;
      border-top: 1px solid #1e293b;
      background: rgba(15, 23, 42, 0.5);
    }
    .system-status {
      display: flex;
      align-items: center;
      gap: 0.65rem;
    }
    .status-indicator-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: #10b981;
      box-shadow: 0 0 8px #10b981;
    }
    .status-meta {
      display: flex;
      flex-direction: column;
    }
    .status-title {
      font-size: 0.75rem;
      font-weight: 600;
      color: #f1f5f9;
    }
    .status-sub {
      font-size: 0.675rem;
      color: #94a3b8;
    }
    @media (max-width: 1024px) {
      .sidebar {
        width: 72px;
      }
      .brand-text, .nav-section-title, .nav-link span, .status-meta {
        display: none;
      }
      .sidebar-brand, .nav-link, .system-status {
        justify-content: center;
      }
    }
  `],
})
export class SidebarComponent {}
