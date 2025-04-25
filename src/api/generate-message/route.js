async function handler({ email }) {
  if (!email) {
    return { error: "Email is required" };
  }

  try {
    // Check if user exists
    const [existingUser] = await sql`
      SELECT id, email, name 
      FROM auth_users 
      WHERE email = ${email}
    `;

    let userId;
    if (!existingUser) {
      // Create new user if doesn't exist
      const [newUser] = await sql`
        INSERT INTO auth_users (email)
        VALUES (${email})
        RETURNING id, email
      `;
      userId = newUser.id;
    } else {
      userId = existingUser.id;
    }

    // Create session that expires in 30 days
    const expires = new Date();
    expires.setDate(expires.getDate() + 30);
    const sessionToken = crypto.randomUUID();

    // Create new session
    await sql`
      INSERT INTO auth_sessions ("userId", expires, "sessionToken")
      VALUES (${userId}, ${expires}, ${sessionToken})
    `;

    // Set session cookie
    return {
      cookies: [
        {
          name: "next-auth.session-token",
          value: sessionToken,
          expires,
          path: "/",
          httpOnly: true,
          secure: true,
          sameSite: "lax",
        },
      ],
      redirect: "/dashboard",
    };
  } catch (error) {
    console.error("Login error:", error);
    return { error: "Failed to create session" };
  }
}
export async function POST(request) {
  return handler(await request.json());
}