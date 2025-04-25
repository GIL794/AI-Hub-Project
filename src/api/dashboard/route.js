async function handler() {
  const session = getSession();
  if (!session?.user) {
    return { error: "Unauthorized", status: 401 };
  }

  try {
    const [{ total_customers }] = await sql`
      SELECT COUNT(*) as total_customers FROM customers
    `;

    const recent_interactions = await sql`
      SELECT 
        i.*,
        c.name as customer_name,
        c.company as customer_company
      FROM interactions i
      JOIN customers c ON i.customer_id = c.id
      ORDER BY i.created_at DESC
      LIMIT 5
    `;

    const upcoming_contacts = await sql`
      SELECT 
        sc.*,
        c.name as customer_name,
        c.company as customer_company
      FROM scheduled_contacts sc
      JOIN customers c ON sc.customer_id = c.id
      WHERE sc.completed = false
      AND sc.scheduled_date >= NOW()
      ORDER BY sc.scheduled_date ASC
      LIMIT 5
    `;

    return {
      metrics: {
        total_customers,
        recent_interactions_count: recent_interactions.length,
        upcoming_contacts_count: upcoming_contacts.length,
      },
      recent_interactions,
      upcoming_contacts,
    };
  } catch (error) {
    return { error: "Failed to fetch dashboard data", status: 500 };
  }
}
export async function POST(request) {
  return handler(await request.json());
}