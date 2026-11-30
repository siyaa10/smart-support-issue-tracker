import { Component, ChangeDetectionStrategy, OnInit, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SidebarComponent } from './core/components/sidebar.component';
import { TopbarComponent } from './core/components/topbar.component';
import { ToastContainerComponent } from './shared/components/toast-container.component';
import { TicketStore } from './state/ticket.store';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, SidebarComponent, TopbarComponent, ToastContainerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="app-layout">
      <app-sidebar />
      <div class="app-main">
        <app-topbar />
        <main class="app-content">
          <router-outlet />
        </main>
      </div>
    </div>
    <app-toast-container />
  `,
  styles: [`
    .app-layout {
      display: flex;
      min-height: 100vh;
      background: #f8fafc;
    }
    .app-main {
      flex: 1;
      display: flex;
      flex-direction: column;
      min-width: 0;
      overflow: hidden;
    }
    .app-content {
      flex: 1;
      padding: 1.5rem 2rem;
      overflow-y: auto;
      max-width: 100%;
    }
    @media (max-width: 768px) {
      .app-content {
        padding: 1rem;
      }
    }
  `],
})
export class App implements OnInit {
  private readonly store = inject(TicketStore);

  ngOnInit(): void {
    this.store.loadInitialData();
  }
}
