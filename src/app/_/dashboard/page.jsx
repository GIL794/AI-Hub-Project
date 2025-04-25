"use client";
import React from "react";

function MainComponent() {
  const { data: user, loading: userLoading } = useUser();
  const [metrics, setMetrics] = useState(null);
  const [recentInteractions, setRecentInteractions] = useState([]);
  const [upcomingContacts, setUpcomingContacts] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchDashboardData();
    }
  }, [user]);

  const fetchDashboardData = async () => {
    try {
      const response = await fetch("/api/dashboard", {
        method: "POST",
      });

      if (!response.ok) {
        throw new Error(`Error: ${response.status}`);
      }

      const data = await response.json();

      if (data.error) {
        throw new Error(data.error);
      }

      setMetrics(data.metrics);
      setRecentInteractions(data.recent_interactions || []);
      setUpcomingContacts(data.upcoming_contacts || []);
      setLoading(false);
    } catch (err) {
      console.error(err);
      setError("Failed to load dashboard data");
      setLoading(false);
    }
  };

  if (userLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-50">
        <div className="text-xl">Loading...</div>
      </div>
    );
  }

  if (!user) {
    window.location.href = "/account/signin";
    return null;
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-50">
        <div className="text-xl">Loading dashboard data...</div>
      </div>
    );
  }

  const filteredInteractions = recentInteractions.filter((interaction) =>
    interaction.customer_name?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50">
      <nav className="bg-white shadow-md">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-8">
              <h1 className="text-2xl font-bold text-gray-800">
                Business Dashboard
              </h1>
              <div className="hidden md:flex space-x-4">
                <a href="/dashboard" className="text-[#357AFF] font-medium">
                  Dashboard
                </a>
                <a
                  href="/customers"
                  className="text-gray-600 hover:text-[#357AFF]"
                >
                  Customers
                </a>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-gray-600">{user.email}</span>
              <a
                href="/account/logout"
                className="text-[#357AFF] hover:text-[#2E69DE]"
              >
                Sign Out
              </a>
            </div>
          </div>
        </div>
      </nav>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {error && (
          <div className="mb-6 rounded-lg bg-red-50 p-4 text-red-500">
            {error}
          </div>
        )}

        <div className="grid gap-6 md:grid-cols-3">
          <div className="rounded-lg bg-white p-6 shadow-lg">
            <h3 className="text-lg font-semibold text-gray-700">
              Total Customers
            </h3>
            <p className="text-3xl font-bold text-[#357AFF]">
              {metrics?.total_customers || 0}
            </p>
          </div>
          <div className="rounded-lg bg-white p-6 shadow-lg">
            <h3 className="text-lg font-semibold text-gray-700">
              Recent Interactions
            </h3>
            <p className="text-3xl font-bold text-[#357AFF]">
              {metrics?.recent_interactions_count || 0}
            </p>
          </div>
          <div className="rounded-lg bg-white p-6 shadow-lg">
            <h3 className="text-lg font-semibold text-gray-700">
              Pending Follow-ups
            </h3>
            <p className="text-3xl font-bold text-[#357AFF]">
              {metrics?.upcoming_contacts_count || 0}
            </p>
          </div>
        </div>

        <div className="mt-8 flex flex-col space-y-4 md:flex-row md:space-x-4 md:space-y-0">
          <div className="w-full md:w-2/3">
            <div className="rounded-lg bg-white p-6 shadow-lg">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-xl font-semibold text-gray-800">
                  Recent Interactions
                </h2>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Search interactions..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="rounded-lg border border-gray-200 px-4 py-2 focus:border-[#357AFF] focus:outline-none focus:ring-1 focus:ring-[#357AFF]"
                  />
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b text-left">
                      <th className="pb-2">Customer</th>
                      <th className="pb-2">Company</th>
                      <th className="pb-2">Type</th>
                      <th className="pb-2">Date</th>
                      <th className="pb-2">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredInteractions.map((interaction) => (
                      <tr key={interaction.id} className="border-b">
                        <td className="py-2">{interaction.customer_name}</td>
                        <td className="py-2">
                          {interaction.customer_company || "-"}
                        </td>
                        <td className="py-2">{interaction.type}</td>
                        <td className="py-2">
                          {new Date(
                            interaction.created_at
                          ).toLocaleDateString()}
                        </td>
                        <td className="py-2">
                          <span
                            className={`rounded-full px-2 py-1 text-sm ${
                              interaction.status === "completed"
                                ? "bg-green-100 text-green-800"
                                : "bg-yellow-100 text-yellow-800"
                            }`}
                          >
                            {interaction.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                    {filteredInteractions.length === 0 && (
                      <tr>
                        <td
                          colSpan="5"
                          className="py-4 text-center text-gray-500"
                        >
                          No interactions found
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div className="w-full md:w-1/3">
            <div className="rounded-lg bg-white p-6 shadow-lg">
              <h2 className="mb-4 text-xl font-semibold text-gray-800">
                Upcoming Contacts
              </h2>
              <div className="space-y-4">
                {upcomingContacts.map((contact) => (
                  <div
                    key={contact.id}
                    className="rounded-lg border border-gray-200 p-4"
                  >
                    <div className="font-semibold text-gray-800">
                      {contact.customer_name}
                    </div>
                    <div className="text-sm text-gray-600">
                      {contact.customer_company && (
                        <span className="block">
                          {contact.customer_company}
                        </span>
                      )}
                      {contact.type} -{" "}
                      {new Date(contact.scheduled_date).toLocaleDateString()} at{" "}
                      {new Date(contact.scheduled_date).toLocaleTimeString()}
                    </div>
                    <div className="mt-1 text-sm text-gray-500">
                      {contact.description}
                    </div>
                  </div>
                ))}
                {upcomingContacts.length === 0 && (
                  <div className="text-center text-gray-500">
                    No upcoming contacts
                  </div>
                )}
              </div>
            </div>

            <div className="mt-4 space-y-2">
              <a
                href="/customers"
                className="block w-full rounded-lg bg-[#357AFF] px-4 py-3 text-center text-white transition-colors hover:bg-[#2E69DE] focus:outline-none focus:ring-2 focus:ring-[#357AFF] focus:ring-offset-2"
              >
                Manage Customers
              </a>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default MainComponent;