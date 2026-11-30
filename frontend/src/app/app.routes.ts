import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  {
    path: 'dashboard',
    loadComponent: () =>
      import('./features/dashboard/dashboard.component').then((m) => m.DashboardComponent),
  },
  {
    path: 'tickets',
    loadComponent: () =>
      import('./features/tickets/ticket-list/ticket-list.component').then(
        (m) => m.TicketListComponent
      ),
  },
  {
    path: 'tickets/new',
    loadComponent: () =>
      import('./features/tickets/ticket-form/ticket-form.component').then(
        (m) => m.TicketFormComponent
      ),
  },
  {
    path: 'tickets/:id/edit',
    loadComponent: () =>
      import('./features/tickets/ticket-form/ticket-form.component').then(
        (m) => m.TicketFormComponent
      ),
  },
  {
    path: 'tickets/:id',
    loadComponent: () =>
      import('./features/tickets/ticket-detail/ticket-detail.component').then(
        (m) => m.TicketDetailComponent
      ),
  },
  { path: '**', redirectTo: 'dashboard' },
];
