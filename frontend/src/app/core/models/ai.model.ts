import { TicketCategory, TicketPriority } from './ticket.model';

export interface AiAnalysisResult {
  suggestedCategory: TicketCategory;
  suggestedPriority: TicketPriority;
  confidence: number;
  summary: string;
  reasoning: string;
  source: 'gemini-2.0-flash' | 'heuristic-mock-fallback' | 'gemini';
}

export interface AiSolutionResult {
  troubleshootingSteps: string[];
  suggestedResolution: string;
  source: 'gemini-2.0-flash' | 'heuristic-mock-fallback' | 'gemini';
}

export interface AiState<T> {
  status: 'idle' | 'loading' | 'success' | 'error';
  data: T | null;
  error: string | null;
}
