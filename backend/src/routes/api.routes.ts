import { Router } from 'express';
import { getUsers } from '../controllers/user.controller.js';
import {
  getTickets,
  getTicketById,
  createTicket,
  updateTicket,
  deleteTicket,
  updateStatus,
  updateAssignment,
  addComment,
} from '../controllers/ticket.controller.js';
import { getDashboardSummary } from '../controllers/dashboard.controller.js';
import { analyzeTicket, suggestSolution } from '../controllers/ai.controller.js';

const router = Router();

// Health Check
router.get('/health', async (_req, res) => {
  try {
    // Verify the database is reachable instead of reporting a hardcoded status.
    const { pool } = await import('../db/pool.js');
    await pool.query('SELECT 1');
    res.json({
      status: 'healthy',
      database: 'connected',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    res.status(503).json({
      status: 'unhealthy',
      database: 'disconnected',
      timestamp: new Date().toISOString(),
    });
  }
});

// Users
router.get('/users', getUsers);

// Dashboard
router.get('/dashboard/summary', getDashboardSummary);

// Tickets
router.get('/tickets', getTickets);
router.get('/tickets/:id', getTicketById);
router.post('/tickets', createTicket);
router.put('/tickets/:id', updateTicket);
router.delete('/tickets/:id', deleteTicket);
router.patch('/tickets/:id/status', updateStatus);
router.patch('/tickets/:id/assignment', updateAssignment);
router.post('/tickets/:id/comments', addComment);

// AI Assistant
router.post('/ai/analyze-ticket', analyzeTicket);
router.post('/ai/suggest-solution', suggestSolution);

export default router;
