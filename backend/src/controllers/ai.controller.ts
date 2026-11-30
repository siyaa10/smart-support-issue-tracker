import { Request, Response } from 'express';
import { aiService } from '../services/ai.service.js';

export async function analyzeTicket(req: Request, res: Response): Promise<void> {
  try {
    const { title, description } = req.body;

    if (!title && !description) {
      res.status(400).json({ error: 'At least title or description is required for AI analysis' });
      return;
    }

    const result = await aiService.analyzeTicket(title || '', description || '');
    res.json(result);
  } catch (error) {
    console.error('Error in analyzeTicket controller:', error);
    res.status(500).json({ error: 'Failed to perform AI ticket analysis' });
  }
}

export async function suggestSolution(req: Request, res: Response): Promise<void> {
  try {
    const { title, description, category } = req.body;

    if (!title && !description) {
      res.status(400).json({ error: 'Title and description are required for solution suggestions' });
      return;
    }

    const result = await aiService.suggestSolution(title || '', description || '', category || 'General Support');
    res.json(result);
  } catch (error) {
    console.error('Error in suggestSolution controller:', error);
    res.status(500).json({ error: 'Failed to generate solution recommendations' });
  }
}
