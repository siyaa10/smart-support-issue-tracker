import { Request, Response } from 'express';
import { pool } from '../db/pool.js';

export async function getTickets(req: Request, res: Response): Promise<void> {
  try {
    const {
      search,
      category,
      status,
      priority,
      assignedToId,
      dateFrom,
      dateTo,
      sortBy = 'created_at',
      sortOrder = 'desc',
    } = req.query;

    const conditions: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    if (search && typeof search === 'string' && search.trim() !== '') {
      conditions.push(`(t.ticket_code ILIKE $${paramIndex} OR t.title ILIKE $${paramIndex})`);
      values.push(`%${search.trim()}%`);
      paramIndex++;
    }

    if (category && category !== 'ALL') {
      conditions.push(`t.category = $${paramIndex}`);
      values.push(category);
      paramIndex++;
    }

    if (status && status !== 'ALL') {
      conditions.push(`t.status = $${paramIndex}`);
      values.push(status);
      paramIndex++;
    }

    if (priority && priority !== 'ALL') {
      conditions.push(`t.priority = $${paramIndex}`);
      values.push(priority);
      paramIndex++;
    }

    if (assignedToId && assignedToId !== 'ALL') {
      conditions.push(`t.assigned_to_id = $${paramIndex}`);
      values.push(assignedToId);
      paramIndex++;
    }

    if (dateFrom && typeof dateFrom === 'string') {
      conditions.push(`t.created_at >= $${paramIndex}`);
      values.push(`${dateFrom} 00:00:00.000+00`);
      paramIndex++;
    }

    if (dateTo && typeof dateTo === 'string') {
      conditions.push(`t.created_at <= $${paramIndex}`);
      values.push(`${dateTo} 23:59:59.999+00`);
      paramIndex++;
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const allowedSortFields: Record<string, string> = {
      created_at: 't.created_at',
      due_date: 't.due_date',
      title: 't.title',
      status: 't.status',
      priority: 't.priority',
      ticket_code: 't.ticket_code',
    };

    const sortColumn = allowedSortFields[sortBy as string] || 't.created_at';
    const direction = (sortOrder as string)?.toLowerCase() === 'asc' ? 'ASC' : 'DESC';

    const query = `
      SELECT 
        t.id,
        t.ticket_code as "ticketCode",
        t.title,
        t.description,
        t.category,
        t.priority,
        t.status,
        t.due_date as "dueDate",
        t.created_at as "createdAt",
        t.updated_at as "updatedAt",
        t.resolved_at as "resolvedAt",
        json_build_object(
          'id', u1.id,
          'fullName', u1.full_name,
          'email', u1.email,
          'avatarUrl', u1.avatar_url
        ) as reporter,
        CASE 
          WHEN u2.id IS NOT NULL THEN json_build_object(
            'id', u2.id,
            'fullName', u2.full_name,
            'email', u2.email,
            'avatarUrl', u2.avatar_url
          )
          ELSE NULL 
        END as "assignedTo",
        COALESCE(c.comment_count, 0) as "commentCount"
      FROM tickets t
      JOIN users u1 ON t.reporter_id = u1.id
      LEFT JOIN users u2 ON t.assigned_to_id = u2.id
      LEFT JOIN (
        SELECT ticket_id, COUNT(*) as comment_count
        FROM ticket_comments
        GROUP BY ticket_id
      ) c ON t.id = c.ticket_id
      ${whereClause}
      ORDER BY ${sortColumn} ${direction};
    `;

    const result = await pool.query(query, values);

    res.json({
      total: result.rows.length,
      data: result.rows,
    });
  } catch (error) {
    console.error('Error in getTickets:', error);
    res.status(500).json({ error: 'Failed to retrieve tickets' });
  }
}

export async function getTicketById(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;

    // Fetch ticket with reporter & assignee
    const ticketRes = await pool.query(`
      SELECT 
        t.id,
        t.ticket_code as "ticketCode",
        t.title,
        t.description,
        t.category,
        t.priority,
        t.status,
        t.due_date as "dueDate",
        t.created_at as "createdAt",
        t.updated_at as "updatedAt",
        t.resolved_at as "resolvedAt",
        json_build_object(
          'id', u1.id,
          'fullName', u1.full_name,
          'email', u1.email,
          'avatarUrl', u1.avatar_url
        ) as reporter,
        CASE 
          WHEN u2.id IS NOT NULL THEN json_build_object(
            'id', u2.id,
            'fullName', u2.full_name,
            'email', u2.email,
            'avatarUrl', u2.avatar_url
          )
          ELSE NULL 
        END as "assignedTo"
      FROM tickets t
      JOIN users u1 ON t.reporter_id = u1.id
      LEFT JOIN users u2 ON t.assigned_to_id = u2.id
      WHERE t.id = $1;
    `, [id]);

    if (ticketRes.rows.length === 0) {
      res.status(404).json({ error: 'Ticket not found' });
      return;
    }

    const ticket = ticketRes.rows[0];

    // Fetch comments
    const commentsRes = await pool.query(`
      SELECT 
        c.id,
        c.ticket_id as "ticketId",
        c.content,
        c.created_at as "createdAt",
        json_build_object(
          'id', u.id,
          'fullName', u.full_name,
          'email', u.email,
          'avatarUrl', u.avatar_url
        ) as author
      FROM ticket_comments c
      JOIN users u ON c.author_id = u.id
      WHERE c.ticket_id = $1
      ORDER BY c.created_at ASC;
    `, [id]);

    // Fetch activities
    const activitiesRes = await pool.query(`
      SELECT 
        a.id,
        a.ticket_id as "ticketId",
        a.action_type as "actionType",
        a.field_changed as "fieldChanged",
        a.old_value as "oldValue",
        a.new_value as "newValue",
        a.created_at as "createdAt",
        CASE 
          WHEN u.id IS NOT NULL THEN json_build_object(
            'id', u.id,
            'fullName', u.full_name,
            'avatarUrl', u.avatar_url
          )
          ELSE NULL 
        END as actor
      FROM ticket_activities a
      LEFT JOIN users u ON a.actor_id = u.id
      WHERE a.ticket_id = $1
      ORDER BY a.created_at DESC;
    `, [id]);

    res.json({
      ...ticket,
      comments: commentsRes.rows,
      activities: activitiesRes.rows,
    });
  } catch (error) {
    console.error('Error in getTicketById:', error);
    res.status(500).json({ error: 'Failed to retrieve ticket details' });
  }
}

export async function createTicket(req: Request, res: Response): Promise<void> {
  const client = await pool.connect();
  try {
    const { title, description, category, priority = 'Medium', assignedToId, dueDate, reporterId } = req.body;

    if (!title || title.trim().length < 5) {
      res.status(400).json({ error: 'Title must be at least 5 characters long' });
      return;
    }

    if (!description || description.trim().length < 5) {
      res.status(400).json({ error: 'Description must be at least 5 characters long' });
      return;
    }

    if (!category || !dueDate) {
      res.status(400).json({ error: 'Category and due date are required' });
      return;
    }

    // Default reporter if omitted
    let effectiveReporterId = reporterId;
    if (!effectiveReporterId) {
      const defaultUserRes = await client.query(`SELECT id FROM users LIMIT 1`);
      effectiveReporterId = defaultUserRes.rows[0].id;
    }

    await client.query('BEGIN');

    // Insert ticket (ticket_code generated by trigger)
    const insertRes = await client.query(`
      INSERT INTO tickets (title, description, category, priority, status, reporter_id, assigned_to_id, due_date)
      VALUES ($1, $2, $3, $4, 'Open', $5, $6, $7)
      RETURNING *;
    `, [title.trim(), description.trim(), category, priority, effectiveReporterId, assignedToId || null, dueDate]);

    const created = insertRes.rows[0];

    // Log CREATED activity
    await client.query(`
      INSERT INTO ticket_activities (ticket_id, actor_id, action_type, field_changed, old_value, new_value)
      VALUES ($1, $2, 'CREATED', NULL, NULL, 'Ticket created');
    `, [created.id, effectiveReporterId]);

    // If assigned on creation, log assignment activity
    if (assignedToId) {
      const assignedUserRes = await client.query(`SELECT full_name FROM users WHERE id = $1`, [assignedToId]);
      const assigneeName = assignedUserRes.rows[0]?.full_name || 'Assigned User';
      await client.query(`
        INSERT INTO ticket_activities (ticket_id, actor_id, action_type, field_changed, old_value, new_value)
        VALUES ($1, $2, 'ASSIGNMENT_CHANGED', 'assigned_to', 'Unassigned', $3);
      `, [created.id, effectiveReporterId, assigneeName]);
    }

    await client.query('COMMIT');

    // Return populated ticket
    const fullRes = await pool.query(`
      SELECT 
        t.id,
        t.ticket_code as "ticketCode",
        t.title,
        t.description,
        t.category,
        t.priority,
        t.status,
        t.due_date as "dueDate",
        t.created_at as "createdAt",
        t.updated_at as "updatedAt",
        t.resolved_at as "resolvedAt",
        json_build_object('id', u1.id, 'fullName', u1.full_name, 'email', u1.email, 'avatarUrl', u1.avatar_url) as reporter,
        CASE 
          WHEN u2.id IS NOT NULL THEN json_build_object('id', u2.id, 'fullName', u2.full_name, 'email', u2.email, 'avatarUrl', u2.avatar_url)
          ELSE NULL 
        END as "assignedTo",
        0 as "commentCount"
      FROM tickets t
      JOIN users u1 ON t.reporter_id = u1.id
      LEFT JOIN users u2 ON t.assigned_to_id = u2.id
      WHERE t.id = $1;
    `, [created.id]);

    res.status(201).json(fullRes.rows[0]);
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error creating ticket:', error);
    res.status(500).json({ error: 'Failed to create ticket' });
  } finally {
    client.release();
  }
}

export async function updateTicket(req: Request, res: Response): Promise<void> {
  const client = await pool.connect();
  try {
    const { id } = req.params;
    const { title, description, category, priority, status, assignedToId, dueDate, actorId } = req.body;

    await client.query('BEGIN');

    // Fetch existing
    const existingRes = await client.query(`SELECT * FROM tickets WHERE id = $1`, [id]);
    if (existingRes.rows.length === 0) {
      await client.query('ROLLBACK');
      res.status(404).json({ error: 'Ticket not found' });
      return;
    }

    const old = existingRes.rows[0];

    const updateRes = await client.query(`
      UPDATE tickets
      SET 
        title = COALESCE($1, title),
        description = COALESCE($2, description),
        category = COALESCE($3, category),
        priority = COALESCE($4, priority),
        status = COALESCE($5, status),
        assigned_to_id = $6,
        due_date = COALESCE($7, due_date)
      WHERE id = $8
      RETURNING *;
    `, [title, description, category, priority, status, assignedToId !== undefined ? assignedToId : old.assigned_to_id, dueDate, id]);

    // Log changes if status changed
    if (status && status !== old.status) {
      await client.query(`
        INSERT INTO ticket_activities (ticket_id, actor_id, action_type, field_changed, old_value, new_value)
        VALUES ($1, $2, 'STATUS_CHANGED', 'status', $3, $4);
      `, [id, actorId || null, old.status, status]);
    }

    // Log assignment change
    if (assignedToId !== undefined && assignedToId !== old.assigned_to_id) {
      const oldUser = old.assigned_to_id ? (await client.query(`SELECT full_name FROM users WHERE id = $1`, [old.assigned_to_id])).rows[0]?.full_name : 'Unassigned';
      const newUser = assignedToId ? (await client.query(`SELECT full_name FROM users WHERE id = $1`, [assignedToId])).rows[0]?.full_name : 'Unassigned';
      await client.query(`
        INSERT INTO ticket_activities (ticket_id, actor_id, action_type, field_changed, old_value, new_value)
        VALUES ($1, $2, 'ASSIGNMENT_CHANGED', 'assigned_to', $3, $4);
      `, [id, actorId || null, oldUser, newUser]);
    }

    await client.query('COMMIT');

    // Return populated ticket
    const fullRes = await pool.query(`
      SELECT 
        t.id,
        t.ticket_code as "ticketCode",
        t.title,
        t.description,
        t.category,
        t.priority,
        t.status,
        t.due_date as "dueDate",
        t.created_at as "createdAt",
        t.updated_at as "updatedAt",
        t.resolved_at as "resolvedAt",
        json_build_object('id', u1.id, 'fullName', u1.full_name, 'email', u1.email, 'avatarUrl', u1.avatar_url) as reporter,
        CASE 
          WHEN u2.id IS NOT NULL THEN json_build_object('id', u2.id, 'fullName', u2.full_name, 'email', u2.email, 'avatarUrl', u2.avatar_url)
          ELSE NULL 
        END as "assignedTo"
      FROM tickets t
      JOIN users u1 ON t.reporter_id = u1.id
      LEFT JOIN users u2 ON t.assigned_to_id = u2.id
      WHERE t.id = $1;
    `, [id]);

    res.json(fullRes.rows[0]);
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error updating ticket:', error);
    res.status(500).json({ error: 'Failed to update ticket' });
  } finally {
    client.release();
  }
}

export async function deleteTicket(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const deleteRes = await pool.query(`DELETE FROM tickets WHERE id = $1 RETURNING ticket_code`, [id]);
    if (deleteRes.rows.length === 0) {
      res.status(404).json({ error: 'Ticket not found' });
      return;
    }
    res.json({ success: true, message: `Ticket ${deleteRes.rows[0].ticket_code} deleted successfully`, deletedId: id });
  } catch (error) {
    console.error('Error deleting ticket:', error);
    res.status(500).json({ error: 'Failed to delete ticket' });
  }
}

export async function updateStatus(req: Request, res: Response): Promise<void> {
  const client = await pool.connect();
  try {
    const { id } = req.params;
    const { status, actorId } = req.body;

    if (!['Open', 'In Progress', 'Resolved', 'Closed'].includes(status)) {
      res.status(400).json({ error: 'Invalid status value' });
      return;
    }

    await client.query('BEGIN');

    const existing = await client.query(`SELECT status FROM tickets WHERE id = $1`, [id]);
    if (existing.rows.length === 0) {
      await client.query('ROLLBACK');
      res.status(404).json({ error: 'Ticket not found' });
      return;
    }

    const oldStatus = existing.rows[0].status;

    const updateRes = await client.query(`
      UPDATE tickets
      SET status = $1
      WHERE id = $2
      RETURNING *;
    `, [status, id]);

    const activityRes = await client.query(`
      INSERT INTO ticket_activities (ticket_id, actor_id, action_type, field_changed, old_value, new_value)
      VALUES ($1, $2, 'STATUS_CHANGED', 'status', $3, $4)
      RETURNING id, action_type as "actionType", old_value as "oldValue", new_value as "newValue", created_at as "createdAt";
    `, [id, actorId || null, oldStatus, status]);

    await client.query('COMMIT');

    res.json({
      id,
      status: updateRes.rows[0].status,
      resolvedAt: updateRes.rows[0].resolved_at,
      updatedAt: updateRes.rows[0].updated_at,
      activity: activityRes.rows[0],
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error in updateStatus:', error);
    res.status(500).json({ error: 'Failed to update ticket status' });
  } finally {
    client.release();
  }
}

export async function updateAssignment(req: Request, res: Response): Promise<void> {
  const client = await pool.connect();
  try {
    const { id } = req.params;
    const { assignedToId, actorId } = req.body;

    await client.query('BEGIN');

    const existingRes = await client.query(`
      SELECT t.assigned_to_id, u.full_name as old_assignee_name
      FROM tickets t
      LEFT JOIN users u ON t.assigned_to_id = u.id
      WHERE t.id = $1;
    `, [id]);

    if (existingRes.rows.length === 0) {
      await client.query('ROLLBACK');
      res.status(404).json({ error: 'Ticket not found' });
      return;
    }

    const oldAssignee = existingRes.rows[0].old_assignee_name || 'Unassigned';

    let newAssignee = 'Unassigned';
    if (assignedToId) {
      const userRes = await client.query(`SELECT full_name FROM users WHERE id = $1`, [assignedToId]);
      newAssignee = userRes.rows[0]?.full_name || 'Assigned User';
    }

    await client.query(`
      UPDATE tickets
      SET assigned_to_id = $1
      WHERE id = $2;
    `, [assignedToId || null, id]);

    const activityRes = await client.query(`
      INSERT INTO ticket_activities (ticket_id, actor_id, action_type, field_changed, old_value, new_value)
      VALUES ($1, $2, 'ASSIGNMENT_CHANGED', 'assigned_to', $3, $4)
      RETURNING id, action_type as "actionType", old_value as "oldValue", new_value as "newValue", created_at as "createdAt";
    `, [id, actorId || null, oldAssignee, newAssignee]);

    await client.query('COMMIT');

    const userObjRes = assignedToId ? await pool.query(`SELECT id, full_name as "fullName", email, avatar_url as "avatarUrl" FROM users WHERE id = $1`, [assignedToId]) : null;

    res.json({
      id,
      assignedTo: userObjRes?.rows[0] || null,
      activity: activityRes.rows[0],
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error updating assignment:', error);
    res.status(500).json({ error: 'Failed to update assignment' });
  } finally {
    client.release();
  }
}

export async function addComment(req: Request, res: Response): Promise<void> {
  const client = await pool.connect();
  try {
    const { id } = req.params;
    const { content, authorId } = req.body;

    if (!content || content.trim().length === 0) {
      res.status(400).json({ error: 'Comment content cannot be empty' });
      return;
    }

    let effectiveAuthorId = authorId;
    if (!effectiveAuthorId) {
      const defaultUser = await client.query(`SELECT id FROM users LIMIT 1`);
      effectiveAuthorId = defaultUser.rows[0].id;
    }

    await client.query('BEGIN');

    const commentRes = await client.query(`
      INSERT INTO ticket_comments (ticket_id, author_id, content)
      VALUES ($1, $2, $3)
      RETURNING id, ticket_id as "ticketId", content, created_at as "createdAt";
    `, [id, effectiveAuthorId, content.trim()]);

    const userRes = await client.query(`
      SELECT id, full_name as "fullName", email, avatar_url as "avatarUrl"
      FROM users
      WHERE id = $1;
    `, [effectiveAuthorId]);

    const author = userRes.rows[0];

    // Log activity
    await client.query(`
      INSERT INTO ticket_activities (ticket_id, actor_id, action_type, field_changed, old_value, new_value)
      VALUES ($1, $2, 'COMMENT_ADDED', 'comment', NULL, $3);
    `, [id, effectiveAuthorId, `Comment posted by ${author.fullName}`]);

    await client.query('COMMIT');

    res.status(201).json({
      ...commentRes.rows[0],
      author,
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error adding comment:', error);
    res.status(500).json({ error: 'Failed to add comment' });
  } finally {
    client.release();
  }
}
