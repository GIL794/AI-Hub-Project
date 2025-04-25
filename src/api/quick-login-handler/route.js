async function handler({ email }) {
  if (!email) {
    return { error: "Email is required" };
  }

  try {
    // Find or create user
    let user = await sql`
      SELECT * FROM auth_users 
      WHERE email = ${email}
      LIMIT 1
    `;

    if (!user.length) {
      const [newUser] = await sql`
        INSERT INTO auth_users (email, name)
        VALUES (${email}, ${email})
        RETURNING *
      `;
      user = newUser;
    } else {
      user = user[0];
    }

    // Create session
    const expires = new Date();
    expires.setDate(expires.getDate() + 30);
    const sessionToken = crypto.randomUUID();

    await sql`
      INSERT INTO auth_sessions ("userId", expires, "sessionToken")
      VALUES (${user.id}, ${expires}, ${sessionToken})
    `;

    // Return cookie info and redirect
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