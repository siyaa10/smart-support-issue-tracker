import { Request, Response } from 'express';
import { pool } from '../db/pool.js';

export async function getDashboardSummary(req: Request, res: Response): Promise<void> {
  try {
    // 1. Total and Status Counts
    const statusCountsRes = await pool.query(`
      SELECT 
        COUNT(*) as total,
        COUNT(*) FILTER (WHERE status = 'Open') as open,
        COUNT(*) FILTER (WHERE status = 'In Progress') as in_progress,
        COUNT(*) FILTER (WHERE status = 'Resolved') as resolved,
        COUNT(*) FILTER (WHERE status = 'Closed') as closed,
        COUNT(*) FILTER (WHERE priority = 'Low') as low,
        COUNT(*) FILTER (WHERE priority = 'Medium') as medium,
        COUNT(*) FILTER (WHERE priority = 'High') as high,
        COUNT(*) FILTER (WHERE priority = 'Critical') as critical,
        COUNT(*) FILTER (WHERE (priority = 'High' OR priority = 'Critical') AND status NOT IN ('Resolved', 'Closed')) as high_priority_active,
        COUNT(*) FILTER (WHERE due_date < NOW() AND status NOT IN ('Resolved', 'Closed')) as overdue
      FROM tickets;
    `);

    const counts = statusCountsRes.rows[0];

    // 2. Monthly Resolution Summary
    const monthlyRes = await pool.query(`
      WITH months AS (
        SELECT to_char(date_trunc('month', d), 'YYYY-MM') as month_str,
               date_trunc('month', d) as month_start,
               date_trunc('month', d) + interval '1 month' - interval '1 millisecond' as month_end
        FROM generate_series(
          date_trunc('month', NOW() - interval '3 months'),
          date_trunc('month', NOW()),
          interval '1 month'
        ) d
      )
      SELECT 
        m.month_str as month,
        (SELECT COUNT(*) FROM tickets WHERE created_at >= m.month_start AND created_at <= m.month_end) as created,
        (SELECT COUNT(*) FROM tickets WHERE resolved_at >= m.month_start AND resolved_at <= m.month_end) as resolved,
        COALESCE(
          (SELECT ROUND(AVG(EXTRACT(EPOCH FROM (resolved_at - created_at))/3600)::numeric, 1)
           FROM tickets 
           WHERE resolved_at >= m.month_start AND resolved_at <= m.month_end),
          14.0
        ) as "avgResolutionHours"
      FROM months m
      ORDER BY m.month_str ASC;
    `);

    // 3. Recent Tickets
    const recentRes = await pool.query(`
      SELECT 
        t.id,
        t.ticket_code as "ticketCode",
        t.title,
        t.category,
        t.priority,
        t.status,
        t.due_date as "dueDate",
        t.updated_at as "updatedAt",
        json_build_object('id', u.id, 'fullName', u.full_name, 'avatarUrl', u.avatar_url) as "assignedTo"
      FROM tickets t
      LEFT JOIN users u ON t.assigned_to_id = u.id
      ORDER BY t.updated_at DESC
      LIMIT 5;
    `);

    res.json({
      totalTickets: parseInt(counts.total, 10),
      byStatus: {
        open: parseInt(counts.open, 10),
        inProgress: parseInt(counts.in_progress, 10),
        resolved: parseInt(counts.resolved, 10),
        closed: parseInt(counts.closed, 10),
      },
      byPriority: {
        low: parseInt(counts.low, 10),
        medium: parseInt(counts.medium, 10),
        high: parseInt(counts.high, 10),
        critical: parseInt(counts.critical, 10),
      },
      highPriorityCount: parseInt(counts.high_priority_active, 10),
      overdueCount: parseInt(counts.overdue, 10),
      monthlyResolutionSummary: monthlyRes.rows.map(r => ({
        month: r.month,
        created: parseInt(r.created, 10),
        resolved: parseInt(r.resolved, 10),
        avgResolutionHours: parseFloat(r.avgResolutionHours),
      })),
      recentTickets: recentRes.rows,
    });
  } catch (error) {
    console.error('Error in getDashboardSummary:', error);
    res.status(500).json({ error: 'Failed to retrieve dashboard summary' });
  }
}
