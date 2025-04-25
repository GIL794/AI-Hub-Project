async function handler({ method, body, query }) {
  const session = getSession();
  if (!session?.user) {
    return { error: "Unauthorized", status: 401 };
  }

  switch (method) {
    case "POST": {
      const { action, ...data } = body;

      switch (action) {
        case "create": {
          const { name, email, phone, company } = data;
          if (!name || !email) {
            return { error: "Name and email are required", status: 400 };
          }

          try {
            const [customer] = await sql`
              INSERT INTO customers (name, email, phone, company)
              VALUES (${name}, ${email}, ${phone}, ${company})
              RETURNING *
            `;
            return { customer };
          } catch (error) {
            if (error.code === "23505") {
              return { error: "Email already exists", status: 400 };
            }
            return { error: "Failed to create customer", status: 500 };
          }
        }

        case "update": {
          const { id, ...updates } = data;
          if (!id) {
            return { error: "Customer ID is required", status: 400 };
          }

          const setValues = [];
          const values = [];
          let paramCount = 1;

          Object.entries(updates).forEach(([key, value]) => {
            if (value !== undefined) {
              setValues.push(`${key} = $${paramCount}`);
              values.push(value);
              paramCount++;
            }
          });

          values.push(id);
          const query = `
            UPDATE customers 
            SET ${setValues.join(", ")}, updated_at = CURRENT_TIMESTAMP
            WHERE id = $${paramCount}
            RETURNING *
          `;

          const [customer] = await sql(query, values);
          return { customer };
        }

        case "add_note": {
          const { customer_id, note } = data;
          if (!customer_id || !note) {
            return { error: "Customer ID and note are required", status: 400 };
          }

          const [newNote] = await sql`
            INSERT INTO customer_notes (customer_id, note, created_by)
            VALUES (${customer_id}, ${note}, ${session.user.id})
            RETURNING *
          `;
          return { note: newNote };
        }

        case "add_interaction": {
          const { customer_id, type, direction, content, status } = data;
          if (!customer_id || !type || !direction || !content || !status) {
            return { error: "Missing required fields", status: 400 };
          }

          const [interaction] = await sql`
            INSERT INTO interactions 
            (customer_id, type, direction, content, status, created_by)
            VALUES 
            (${customer_id}, ${type}, ${direction}, ${content}, ${status}, ${session.user.id})
            RETURNING *
          `;
          return { interaction };
        }

        case "schedule_contact": {
          const { customer_id, type, scheduled_date, description } = data;
          if (!customer_id || !type || !scheduled_date) {
            return { error: "Missing required fields", status: 400 };
          }

          const [contact] = await sql`
            INSERT INTO scheduled_contacts 
            (customer_id, type, scheduled_date, description, created_by)
            VALUES 
            (${customer_id}, ${type}, ${scheduled_date}, ${description}, ${session.user.id})
            RETURNING *
          `;
          return { contact };
        }

        case "list_interactions": {
          const { limit = 5 } = data;
          const interactions = await sql`
            SELECT i.*, c.name as customer_name
            FROM interactions i
            JOIN customers c ON c.id = i.customer_id
            ORDER BY i.created_at DESC
            LIMIT ${limit}
          `;
          return { interactions };
        }

        case "list_scheduled_contacts": {
          const { completed = false, limit = 5 } = data;
          const contacts = await sql`
            SELECT sc.*, c.name as customer_name
            FROM scheduled_contacts sc
            JOIN customers c ON c.id = sc.customer_id
            WHERE sc.completed = ${completed}
            ORDER BY sc.scheduled_date ASC
            LIMIT ${limit}
          `;
          return { contacts };
        }
      }
    }

    case "GET": {
      const { id, search, limit = 10, offset = 0 } = query;

      if (id) {
        const [customer] = await sql`
          SELECT c.*, 
            (SELECT json_agg(n.*) FROM customer_notes n WHERE n.customer_id = c.id) as notes,
            (SELECT json_agg(i.*) FROM interactions i WHERE i.customer_id = c.id) as interactions,
            (SELECT json_agg(s.*) FROM scheduled_contacts s WHERE s.customer_id = c.id) as scheduled_contacts
          FROM customers c
          WHERE c.id = ${id}
        `;
        return { customer };
      }

      let queryStr = "SELECT * FROM customers WHERE 1=1";
      const values = [];
      let paramCount = 1;

      if (search) {
        queryStr += ` AND (
          LOWER(name) LIKE $${paramCount} OR 
          LOWER(email) LIKE $${paramCount} OR 
          LOWER(company) LIKE $${paramCount}
        )`;
        values.push(`%${search.toLowerCase()}%`);
        paramCount++;
      }

      queryStr += ` ORDER BY created_at DESC LIMIT $${paramCount} OFFSET $${
        paramCount + 1
      }`;
      values.push(limit, offset);

      const customers = await sql(queryStr, values);
      const [{ count }] = await sql`SELECT COUNT(*) FROM customers`;

      return { customers, total: count };
    }

    default:
      return { error: "Method not allowed", status: 405 };
  }
}
export async function POST(request) {
  return handler(await request.json());
}