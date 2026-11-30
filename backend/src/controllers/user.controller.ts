import { Request, Response } from 'express';
import { pool } from '../db/pool.js';

export async function getUsers(req: Request, res: Response): Promise<void> {
  try {
    const result = await pool.query(`
      SELECT id, email, full_name as "fullName", role, avatar_url as "avatarUrl", created_at as "createdAt"
      FROM users
      ORDER BY full_name ASC;
    `);
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ error: 'Failed to retrieve team members' });
  }
}
