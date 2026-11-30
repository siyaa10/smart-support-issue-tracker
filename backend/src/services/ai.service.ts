import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';

dotenv.config();

export interface AiAnalysisResult {
  suggestedCategory: 'Technical Issue' | 'Bug Report' | 'Feature Request' | 'Account Issue' | 'General Support';
  suggestedPriority: 'Low' | 'Medium' | 'High' | 'Critical';
  confidence: number;
  summary: string;
  reasoning: string;
  source: 'gemini-2.0-flash' | 'heuristic-mock-fallback';
}

export interface AiSolutionResult {
  troubleshootingSteps: string[];
  suggestedResolution: string;
  source: 'gemini-2.0-flash' | 'heuristic-mock-fallback';
}

export class AiService {
  private genAI: GoogleGenerativeAI | null = null;

  constructor() {
    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey && apiKey.trim() !== '') {
      try {
        this.genAI = new GoogleGenerativeAI(apiKey);
      } catch (err) {
        console.warn('[AiService] Failed to initialize GoogleGenerativeAI client:', err);
      }
    } else {
      console.log('[AiService] GEMINI_API_KEY not set. Rule-based heuristic fallback active.');
    }
  }

  async analyzeTicket(title: string, description: string): Promise<AiAnalysisResult> {
    const text = `${title} ${description}`.trim();

    if (this.genAI) {
      try {
        const model = this.genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });
        const prompt = `
You are an expert IT support triage assistant. Analyze this support ticket:
Title: "${title}"
Description: "${description}"

Respond with ONLY valid JSON with this exact schema:
{
  "suggestedCategory": "Technical Issue" | "Bug Report" | "Feature Request" | "Account Issue" | "General Support",
  "suggestedPriority": "Low" | "Medium" | "High" | "Critical",
  "confidence": 0.0 to 1.0,
  "summary": "1-2 sentence executive summary of the core issue",
  "reasoning": "brief explanation of priority and category assignment"
}
`;
        const result = await model.generateContent(prompt);
        const responseText = result.response.text();
        const jsonMatch = responseText.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]);
          return {
            suggestedCategory: parsed.suggestedCategory || 'General Support',
            suggestedPriority: parsed.suggestedPriority || 'Medium',
            confidence: parsed.confidence || 0.95,
            summary: parsed.summary || title,
            reasoning: parsed.reasoning || 'Categorized using Gemini 2.0 Flash semantic analysis.',
            source: 'gemini-2.0-flash',
          };
        }
      } catch (geminiError) {
        console.warn('[AiService] Gemini API call failed or timed out. Falling back to heuristic engine:', geminiError);
      }
    }

    // Deterministic Rule-Based Heuristic Fallback
    return this.fallbackAnalyze(title, description);
  }

  async suggestSolution(title: string, description: string, category: string): Promise<AiSolutionResult> {
    if (this.genAI) {
      try {
        const model = this.genAI.getGenerativeModel({ model: 'gemini-2.0-flash' });
        const prompt = `
You are a senior support engineer. Recommend actionable troubleshooting steps and draft a resolution summary for this ticket:
Category: "${category}"
Title: "${title}"
Description: "${description}"

Respond with ONLY valid JSON with this exact schema:
{
  "troubleshootingSteps": [
    "step 1",
    "step 2",
    "step 3"
  ],
  "suggestedResolution": "A concise resolution proposal or workaround"
}
`;
        const result = await model.generateContent(prompt);
        const responseText = result.response.text();
        const jsonMatch = responseText.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]);
          return {
            troubleshootingSteps: parsed.troubleshootingSteps || [],
            suggestedResolution: parsed.suggestedResolution || 'Investigate logs and apply software update.',
            source: 'gemini-2.0-flash',
          };
        }
      } catch (geminiError) {
        console.warn('[AiService] Gemini solution suggestion failed. Falling back to heuristic engine:', geminiError);
      }
    }

    return this.fallbackSuggestSolution(title, description, category);
  }

  private fallbackAnalyze(title: string, description: string): AiAnalysisResult {
    const text = `${title} ${description}`.toLowerCase();

    let category: AiAnalysisResult['suggestedCategory'] = 'General Support';
    let priority: AiAnalysisResult['suggestedPriority'] = 'Medium';
    let reasoning = 'Assigned default priority based on standard triage heuristics.';

    // Category Heuristics
    if (/crash|exception|error|bug|broken|timeout|fails|500|504|nullpointer/i.test(text)) {
      category = 'Bug Report';
    } else if (/database|replica|latency|server|cpu|memory|network|redis|postgres|ssl|cdn/i.test(text)) {
      category = 'Technical Issue';
    } else if (/feature|request|dark mode|webhook|add|enhancement|support for/i.test(text)) {
      category = 'Feature Request';
    } else if (/login|sso|saml|account|password|auth|tenant|billing|invoice|gdpr/i.test(text)) {
      category = 'Account Issue';
    }

    // Priority Heuristics
    if (/critical|timeout|down|lockout|crash|payment|stripe|outage|unusable|data loss|p1/i.test(text)) {
      priority = 'Critical';
      reasoning = 'Identified high business impact or user-blocking failure affecting production.';
    } else if (/spike|slow|delay|high|lag|failed|production|alert/i.test(text)) {
      priority = 'High';
      reasoning = 'Significant degradation detected requiring expedited response.';
    } else if (/cosmetic|typo|color|minor|low|inquiry|documentation/i.test(text)) {
      priority = 'Low';
      reasoning = 'Minor issue with negligible operational impact.';
    }

    // Auto-Summary Generator
    const cleanDesc = description.replace(/[\r\n]+/g, ' ').trim();
    const summary = cleanDesc.length > 120 
      ? `${cleanDesc.slice(0, 117)}...` 
      : (cleanDesc || title);

    return {
      suggestedCategory: category,
      suggestedPriority: priority,
      confidence: 0.92,
      summary,
      reasoning,
      source: 'heuristic-mock-fallback',
    };
  }

  private fallbackSuggestSolution(title: string, description: string, category: string): AiSolutionResult {
    const text = `${title} ${description}`.toLowerCase();

    if (/stripe|payment|checkout|gateway/i.test(text)) {
      return {
        troubleshootingSteps: [
          'Inspect outbound socket pool saturation and connection timeout metrics in API gateway.',
          'Verify TLS certificate handshake latency and Stripe webhook endpoint responsiveness.',
          'Enable exponential backoff retry policy for idempotent charge requests.',
        ],
        suggestedResolution: 'Increase reverse-proxy connection keep-alive timeout to 65 seconds and scale connection pool workers.',
        source: 'heuristic-mock-fallback',
      };
    }

    if (/replica|postgres|database|lag/i.test(text)) {
      return {
        troubleshootingSteps: [
          'Execute pg_stat_replication on the primary node to check replay_lag and write_lag bytes.',
          'Inspect active transactions for exclusive table locks blocking WAL sender threads.',
          'Verify available disk IOPS and network bandwidth between primary and replica clusters.',
        ],
        suggestedResolution: 'Tune max_standby_streaming_delay and hot_standby_feedback in postgresql.conf to mitigate replica query cancellations.',
        source: 'heuristic-mock-fallback',
      };
    }

    if (/sso|saml|certificate|okta|login/i.test(text)) {
      return {
        troubleshootingSteps: [
          'Verify x509 expiration date in tenant IDP SAML metadata XML.',
          'Ensure system clock skew is within the allowable 5-minute threshold.',
          'Upload updated public signing certificate to identity provider configuration.',
        ],
        suggestedResolution: 'Renew and bind the valid signing certificate in the SAML SP metadata settings.',
        source: 'heuristic-mock-fallback',
      };
    }

    return {
      troubleshootingSteps: [
        'Reproduce reported symptoms in a staging environment with debug logs enabled.',
        'Review recent deployment commits and infrastructure configuration changes.',
        'Verify client browser/API payload adherence to technical specifications.',
      ],
      suggestedResolution: 'Apply targeted patch addressing the root cause and verify via automated regression test.',
      source: 'heuristic-mock-fallback',
    };
  }
}

export const aiService = new AiService();
