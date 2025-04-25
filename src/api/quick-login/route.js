async function handler({ email }) {
  if (!email) {
    return { error: "Email is required" };
  }

  try {
    const [existingUser] = await sql`
      SELECT id, email, name 
      FROM auth_users 
      WHERE email = ${email}
    `;

    let userId;
    if (!existingUser) {
      const [newUser] = await sql`
        INSERT INTO auth_users (email)
        VALUES (${email})
        RETURNING id, email
      `;
      userId = newUser.id;
    } else {
      userId = existingUser.id;
    }

    const expires = new Date();
    expires.setDate(expires.getDate() + 30);

    const [session] = await sql`
      INSERT INTO auth_sessions ("userId", expires, "sessionToken")
      VALUES (
        ${userId},
        ${expires},
        ${crypto.randomUUID()}
      )
      RETURNING id, "userId", expires, "sessionToken"
    `;

    return {
      session: {
        userId,
        email,
        expires: session.expires,
        sessionToken: session.sessionToken,
      },
    };
  } catch (error) {
    return { error: "Failed to create session" };
  }
}

function MainComponent() {
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState("");

  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    if (!email) {
      setError("Please enter your email");
      setLoading(false);
      return;
    }

    try {
      const response = await fetch("/api/quick-login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email }),
      });

      if (!response.ok) {
        throw new Error("Login failed");
      }

      const data = await response.json();

      if (data.error) {
        throw new Error(data.error);
      }

      if (data.redirect) {
        window.location.href = data.redirect;
      }
    } catch (err) {
      console.error("Login error:", err);
      setError("Could not log in. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-50 p-4">
      <form
        onSubmit={onSubmit}
        className="w-full max-w-md rounded-2xl bg-white p-8 shadow-xl"
      >
        <h1 className="mb-8 text-center text-3xl font-bold text-gray-800">
          Quick Login
        </h1>

        <div className="space-y-6">
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">
              Email
            </label>
            <div className="overflow-hidden rounded-lg border border-gray-200 bg-white px-4 py-3 focus-within:border-[#357AFF] focus-within:ring-1 focus-within:ring-[#357AFF]">
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                className="w-full bg-transparent text-lg outline-none"
              />
            </div>
          </div>

          {error && (
            <div className="rounded-lg bg-red-50 p-3 text-sm text-red-500">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-[#357AFF] px-4 py-3 text-base font-medium text-white transition-colors hover:bg-[#2E69DE] focus:outline-none focus:ring-2 focus:ring-[#357AFF] focus:ring-offset-2 disabled:opacity-50"
          >
            {loading ? "Logging in..." : "Continue"}
          </button>
        </div>
      </form>
    </div>
  );
}
export async function POST(request) {
  return handler(await request.json());
}