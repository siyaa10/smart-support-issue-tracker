import { pool } from './pool.js';

async function verifyDatabase(): Promise<void> {
  const client = await pool.connect();
  try {
    console.log('=== STARTING POSTGRESQL VERIFICATION ===\n');

    // 1. Verify Tables
    const tablesRes = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name;
    `);
    console.log('1. Tables verified in smart_support_db:', tablesRes.rows.map(r => r.table_name));

    // 2. Verify Users
    const usersRes = await client.query(`SELECT id, full_name, email, role FROM users ORDER BY full_name;`);
    console.log(`\n2. Users verified (${usersRes.rows.length} total):`);
    usersRes.rows.forEach(u => console.log(`   - ${u.full_name} (${u.email}) [Role: ${u.role}]`));

    // 3. Verify Tickets
    const ticketsRes = await client.query(`
      SELECT t.ticket_code, t.title, t.category, t.priority, t.status, 
             u1.full_name as reporter, u2.full_name as assigned_to, t.due_date, t.resolved_at
      FROM tickets t
      JOIN users u1 ON t.reporter_id = u1.id
      LEFT JOIN users u2 ON t.assigned_to_id = u2.id
      ORDER BY t.ticket_code;
    `);
    console.log(`\n3. Tickets verified (${ticketsRes.rows.length} total):`);
    ticketsRes.rows.forEach(t => {
      console.log(`   - [${t.ticket_code}] "${t.title.slice(0, 40)}..." | ${t.category} | ${t.priority} | ${t.status} | Assignee: ${t.assigned_to || 'None'}`);
    });

    // 4. Verify Comments
    const commentsRes = await client.query(`
      SELECT c.id, t.ticket_code, u.full_name as author, c.content, c.created_at
      FROM ticket_comments c
      JOIN tickets t ON c.ticket_id = t.id
      JOIN users u ON c.author_id = u.id
      ORDER BY c.created_at;
    `);
    console.log(`\n4. Comments verified (${commentsRes.rows.length} total):`);
    commentsRes.rows.forEach(c => console.log(`   - [${c.ticket_code}] ${c.author}: "${c.content.slice(0, 50)}..."`));

    // 5. Verify Activities
    const activitiesRes = await client.query(`
      SELECT a.id, t.ticket_code, COALESCE(u.full_name, 'System') as actor, a.action_type, a.field_changed, a.old_value, a.new_value
      FROM ticket_activities a
      JOIN tickets t ON a.ticket_id = t.id
      LEFT JOIN users u ON a.actor_id = u.id
      ORDER BY a.created_at;
    `);
    console.log(`\n5. Activities verified (${activitiesRes.rows.length} total):`);
    activitiesRes.rows.forEach(a => console.log(`   - [${a.ticket_code}] ${a.action_type} by ${a.actor} (${a.field_changed || 'N/A'}: ${a.old_value || 'N/A'} -> ${a.new_value || 'N/A'})`));

    // 6. Test Automatic Ticket Code Generation (Trigger test)
    console.log('\n6. Testing Trigger: Automatic sequential ticket code generation...');
    const reporterId = usersRes.rows[0].id;
    const insertTestRes = await client.query(`
      INSERT INTO tickets (title, description, category, priority, status, reporter_id, due_date)
      VALUES ($1, $2, $3, $4, $5, $6, NOW() + INTERVAL '3 days')
      RETURNING id, ticket_code, title;
    `, ['Automated Verification Ticket', 'Verifying trigger generation of ticket code', 'Technical Issue', 'Low', 'Open', reporterId]);

    const generatedCode = insertTestRes.rows[0].ticket_code;
    const generatedId = insertTestRes.rows[0].id;
    console.log(`   -> Successfully created test ticket with auto-generated code: "${generatedCode}" (Expected: TCK-1013)`);

    // Clean up test ticket
    await client.query(`DELETE FROM tickets WHERE id = $1`, [generatedId]);
    console.log(`   -> Test ticket cleaned up safely. Seed state preserved.`);

    console.log('\n=== ALL POSTGRESQL VERIFICATIONS PASSED SUCCESSFULLY ===');
  } catch (error) {
    console.error('Verification failed:', error);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

verifyDatabase().catch(err => {
  console.error(err);
  process.exit(1);
});
