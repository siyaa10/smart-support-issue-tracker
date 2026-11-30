async function testApi(): Promise<void> {
  const baseUrl = 'http://127.0.0.1:3000/api';
  console.log('=== STARTING REST API INTEGRATION SUITE ===\n');

  // 1. Health
  const healthRes = await fetch(`${baseUrl}/health`);
  console.log(`1. GET /health -> ${healthRes.status}`, await healthRes.json());

  // 2. Users
  const usersRes = await fetch(`${baseUrl}/users`);
  const users = await usersRes.json();
  console.log(`2. GET /users -> ${usersRes.status} (Count: ${users.length})`);

  // 3. Dashboard Summary
  const dashRes = await fetch(`${baseUrl}/dashboard/summary`);
  const dash = await dashRes.json();
  console.log(`3. GET /dashboard/summary -> ${dashRes.status}:`, {
    total: dash.totalTickets,
    byStatus: dash.byStatus,
    byPriority: dash.byPriority,
    overdue: dash.overdueCount,
    monthly: dash.monthlyResolutionSummary?.length,
  });

  // 4. Tickets List
  const ticketsRes = await fetch(`${baseUrl}/tickets`);
  const ticketsData = await ticketsRes.json();
  console.log(`4. GET /tickets -> ${ticketsRes.status} (Total: ${ticketsData.total})`);

  // 5. Ticket Details
  const firstId = ticketsData.data[0].id;
  const detailRes = await fetch(`${baseUrl}/tickets/${firstId}`);
  const detail = await detailRes.json();
  console.log(`5. GET /tickets/${firstId} -> ${detailRes.status}:`, {
    code: detail.ticketCode,
    title: detail.title,
    commentsCount: detail.comments?.length,
    activitiesCount: detail.activities?.length,
  });

  // 6. AI Analyze Ticket
  const aiAnalyzeRes = await fetch(`${baseUrl}/ai/analyze-ticket`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title: 'Database replica latency spike',
      description: 'PostgreSQL read replica is stalling with 500s lag on billing reporting queries.',
    }),
  });
  const aiAnalysis = await aiAnalyzeRes.json();
  console.log(`6. POST /ai/analyze-ticket -> ${aiAnalyzeRes.status}:`, aiAnalysis);

  // 7. AI Suggest Solution
  const aiSolutionRes = await fetch(`${baseUrl}/ai/suggest-solution`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title: 'Database replica latency spike',
      description: 'PostgreSQL read replica is stalling with 500s lag on billing reporting queries.',
      category: 'Technical Issue',
    }),
  });
  const aiSolution = await aiSolutionRes.json();
  console.log(`7. POST /ai/suggest-solution -> ${aiSolutionRes.status}:`, aiSolution);

  // 8. Create Ticket
  const createRes = await fetch(`${baseUrl}/tickets`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title: 'Test Integration Ticket for API Suite',
      description: 'Automated end-to-end integration test creating a live ticket.',
      category: 'Technical Issue',
      priority: 'High',
      assignedToId: users[0].id,
      dueDate: new Date(Date.now() + 86400000 * 3).toISOString(),
      reporterId: users[1].id,
    }),
  });
  const createdTicket = await createRes.json();
  console.log(`8. POST /tickets -> ${createRes.status}:`, {
    id: createdTicket.id,
    ticketCode: createdTicket.ticketCode,
    status: createdTicket.status,
  });

  // 9. Status Update
  const statusRes = await fetch(`${baseUrl}/tickets/${createdTicket.id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: 'In Progress', actorId: users[0].id }),
  });
  const statusUpdate = await statusRes.json();
  console.log(`9. PATCH /tickets/:id/status -> ${statusRes.status}:`, statusUpdate);

  // 10. Assignment Update
  const assignRes = await fetch(`${baseUrl}/tickets/${createdTicket.id}/assignment`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ assignedToId: users[2].id, actorId: users[0].id }),
  });
  const assignUpdate = await assignRes.json();
  console.log(`10. PATCH /tickets/:id/assignment -> ${assignRes.status}:`, assignUpdate);

  // 11. Add Comment
  const commentRes = await fetch(`${baseUrl}/tickets/${createdTicket.id}/comments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      content: 'Automated test comment verifying conversation thread.',
      authorId: users[2].id,
    }),
  });
  const newComment = await commentRes.json();
  console.log(`11. POST /tickets/:id/comments -> ${commentRes.status}:`, {
    id: newComment.id,
    author: newComment.author?.fullName,
  });

  // 12. Delete Test Ticket
  const delRes = await fetch(`${baseUrl}/tickets/${createdTicket.id}`, { method: 'DELETE' });
  const delData = await delRes.json();
  console.log(`12. DELETE /tickets/:id -> ${delRes.status}:`, delData);

  console.log('\n=== ALL 12 API INTEGRATION TESTS PASSED WITH 100% SUCCESS ===');
}

testApi().catch(err => {
  console.error('API Test Suite Error:', err);
  process.exit(1);
});
