import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap, catchError, of } from 'rxjs';
import { AiAnalysisResult, AiSolutionResult, AiState } from '../models/ai.model';

@Injectable({ providedIn: 'root' })
export class AiAssistantService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = 'http://127.0.0.1:3000/api/ai';

  // Writable Signals for State Management
  private readonly _analysisState = signal<AiState<AiAnalysisResult>>({
    status: 'idle',
    data: null,
    error: null,
  });

  private readonly _solutionState = signal<AiState<AiSolutionResult>>({
    status: 'idle',
    data: null,
    error: null,
  });

  // Readonly Signals
  readonly analysisState = this._analysisState.asReadonly();
  readonly solutionState = this._solutionState.asReadonly();

  analyzeTicket(title: string, description: string): Observable<AiAnalysisResult | null> {
    this._analysisState.set({ status: 'loading', data: null, error: null });

    return this.http.post<AiAnalysisResult>(`${this.baseUrl}/analyze-ticket`, { title, description }).pipe(
      tap((result) => {
        this._analysisState.set({ status: 'success', data: result, error: null });
      }),
      catchError((err) => {
        const errorMsg = err?.error?.error || 'AI analysis failed';
        this._analysisState.set({ status: 'error', data: null, error: errorMsg });
        return of(null);
      })
    );
  }

  suggestSolution(title: string, description: string, category: string): Observable<AiSolutionResult | null> {
    this._solutionState.set({ status: 'loading', data: null, error: null });

    return this.http.post<AiSolutionResult>(`${this.baseUrl}/suggest-solution`, { title, description, category }).pipe(
      tap((result) => {
        this._solutionState.set({ status: 'success', data: result, error: null });
      }),
      catchError((err) => {
        const errorMsg = err?.error?.error || 'AI solution generation failed';
        this._solutionState.set({ status: 'error', data: null, error: errorMsg });
        return of(null);
      })
    );
  }

  resetAnalysis(): void {
    this._analysisState.set({ status: 'idle', data: null, error: null });
  }

  resetSolution(): void {
    this._solutionState.set({ status: 'idle', data: null, error: null });
  }
}
