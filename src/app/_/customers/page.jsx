"use client";
import React from "react";

function MainComponent() {
  const { data: user, loading: userLoading } = useUser();
  const [customers, setCustomers] = useState([]);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [showMessageModal, setShowMessageModal] = useState(false);
  const [messageType, setMessageType] = useState("followUp");
  const [generatedMessage, setGeneratedMessage] = useState("");
  const [messageLoading, setMessageLoading] = useState(false);

  const [newCustomer, setNewCustomer] = useState({
    name: "",
    email: "",
    phone: "",
    company: "",
  });

  const [newNote, setNewNote] = useState("");
  const [newFollowUp, setNewFollowUp] = useState({
    type: "call",
    scheduled_date: "",
    description: "",
  });

  useEffect(() => {
    if (user) {
      fetchCustomers();
    }
  }, [user, searchQuery]);

  if (userLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-50">
        <div className="text-xl">Loading...</div>
      </div>
    );
  }

  if (!user) {
    window.location.href = "/account/signin?callbackUrl=/customers";
    return null;
  }

  const fetchCustomers = async () => {
    try {
      const response = await fetch(`/api/customers?search=${searchQuery}`);
      if (!response.ok) {
        throw new Error("Failed to fetch customers");
      }
      const data = await response.json();
      setCustomers(data.customers);
      setLoading(false);
    } catch (err) {
      setError("Failed to load customers");
      setLoading(false);
    }
  };

  const handleAddCustomer = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch("/api/customers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "create", ...newCustomer }),
      });
      if (!response.ok) {
        throw new Error("Failed to add customer");
      }
      fetchCustomers();
      setShowAddForm(false);
      setNewCustomer({ name: "", email: "", phone: "", company: "" });
    } catch (err) {
      setError("Failed to add customer");
    }
  };

  const handleAddNote = async () => {
    try {
      await fetch("/api/customers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "add_note",
          customer_id: selectedCustomer.id,
          note: newNote,
        }),
      });
      const response = await fetch(`/api/customers?id=${selectedCustomer.id}`);
      const data = await response.json();
      setSelectedCustomer(data.customer);
      setNewNote("");
    } catch (err) {
      setError("Failed to add note");
    }
  };

  const handleScheduleFollowUp = async (e) => {
    e.preventDefault();
    try {
      await fetch("/api/customers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "schedule_contact",
          customer_id: selectedCustomer.id,
          ...newFollowUp,
        }),
      });
      const response = await fetch(`/api/customers?id=${selectedCustomer.id}`);
      const data = await response.json();
      setSelectedCustomer(data.customer);
      setNewFollowUp({ type: "call", scheduled_date: "", description: "" });
    } catch (err) {
      setError("Failed to schedule follow-up");
    }
  };

  const handleGenerateMessage = async () => {
    setMessageLoading(true);
    try {
      const response = await fetch("/api/generate-message", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerId: selectedCustomer.id,
          messageType,
        }),
      });
      const data = await response.json();
      setGeneratedMessage(data.message);
    } catch (err) {
      setError("Failed to generate message");
    }
    setMessageLoading(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-50">
      <header className="bg-white shadow-md">
        <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-bold text-gray-800">Customers</h1>
            <button
              onClick={() => setShowAddForm(true)}
              className="rounded-lg bg-[#357AFF] px-4 py-2 text-white hover:bg-[#2E69DE]"
            >
              <i className="fas fa-plus mr-2"></i>Add Customer
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl p-4 sm:px-6 lg:px-8">
        <div className="mb-6">
          <input
            type="text"
            placeholder="Search customers..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-lg border border-gray-200 px-4 py-2 focus:border-[#357AFF] focus:outline-none focus:ring-1"
          />
        </div>

        {error && (
          <div className="mb-4 rounded-lg bg-red-50 p-4 text-red-500">
            {error}
          </div>
        )}

        <div className="grid gap-6 md:grid-cols-12">
          <div className="md:col-span-5">
            {loading ? (
              <div className="text-center">Loading customers...</div>
            ) : (
              <div className="space-y-4">
                {customers.map((customer) => (
                  <div
                    key={customer.id}
                    onClick={() => setSelectedCustomer(customer)}
                    className={`cursor-pointer rounded-lg border p-4 transition-colors ${
                      selectedCustomer?.id === customer.id
                        ? "border-[#357AFF] bg-white"
                        : "border-gray-200 bg-white hover:border-[#357AFF]"
                    }`}
                  >
                    <div className="font-semibold">{customer.name}</div>
                    <div className="text-sm text-gray-600">
                      {customer.company}
                    </div>
                    <div className="text-sm text-gray-600">
                      {customer.email}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="md:col-span-7">
            {selectedCustomer && (
              <div className="rounded-lg bg-white p-6 shadow-lg">
                <div className="mb-6 flex items-center justify-between">
                  <h2 className="text-xl font-semibold">Customer Details</h2>
                  <div className="space-x-2">
                    <button
                      onClick={() => setShowMessageModal(true)}
                      className="rounded-lg border border-[#357AFF] px-4 py-2 text-[#357AFF] hover:bg-[#357AFF] hover:text-white"
                    >
                      <i className="fas fa-envelope mr-2"></i>Generate Message
                    </button>
                  </div>
                </div>

                <div className="mb-6 grid gap-4 md:grid-cols-2">
                  <div>
                    <label className="text-sm font-medium text-gray-600">
                      Name
                    </label>
                    <div className="text-lg">{selectedCustomer.name}</div>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-600">
                      Company
                    </label>
                    <div className="text-lg">{selectedCustomer.company}</div>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-600">
                      Email
                    </label>
                    <div className="text-lg">{selectedCustomer.email}</div>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-600">
                      Phone
                    </label>
                    <div className="text-lg">{selectedCustomer.phone}</div>
                  </div>
                </div>

                <div className="mb-6">
                  <h3 className="mb-2 text-lg font-semibold">Notes</h3>
                  <div className="mb-4 space-y-2">
                    {selectedCustomer.notes?.map((note) => (
                      <div
                        key={note.id}
                        className="rounded-lg bg-gray-50 p-3 text-sm"
                      >
                        {note.note}
                        <div className="mt-1 text-xs text-gray-500">
                          {new Date(note.created_at).toLocaleDateString()}
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="flex space-x-2">
                    <input
                      type="text"
                      value={newNote}
                      onChange={(e) => setNewNote(e.target.value)}
                      placeholder="Add a note..."
                      className="flex-1 rounded-lg border border-gray-200 px-3 py-2"
                    />
                    <button
                      onClick={handleAddNote}
                      className="rounded-lg bg-[#357AFF] px-4 py-2 text-white hover:bg-[#2E69DE]"
                    >
                      Add Note
                    </button>
                  </div>
                </div>

                <div>
                  <h3 className="mb-2 text-lg font-semibold">
                    Schedule Follow-up
                  </h3>
                  <form onSubmit={handleScheduleFollowUp} className="space-y-4">
                    <div className="grid gap-4 md:grid-cols-2">
                      <select
                        value={newFollowUp.type}
                        onChange={(e) =>
                          setNewFollowUp({
                            ...newFollowUp,
                            type: e.target.value,
                          })
                        }
                        className="rounded-lg border border-gray-200 px-3 py-2"
                      >
                        <option value="call">Call</option>
                        <option value="meeting">Meeting</option>
                        <option value="email">Email</option>
                      </select>
                      <input
                        type="datetime-local"
                        value={newFollowUp.scheduled_date}
                        onChange={(e) =>
                          setNewFollowUp({
                            ...newFollowUp,
                            scheduled_date: e.target.value,
                          })
                        }
                        className="rounded-lg border border-gray-200 px-3 py-2"
                      />
                    </div>
                    <input
                      type="text"
                      value={newFollowUp.description}
                      onChange={(e) =>
                        setNewFollowUp({
                          ...newFollowUp,
                          description: e.target.value,
                        })
                      }
                      placeholder="Description"
                      className="w-full rounded-lg border border-gray-200 px-3 py-2"
                    />
                    <button
                      type="submit"
                      className="rounded-lg bg-[#357AFF] px-4 py-2 text-white hover:bg-[#2E69DE]"
                    >
                      Schedule
                    </button>
                  </form>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {showAddForm && (
        <div className="fixed inset-0 z-10 overflow-y-auto">
          <div className="flex min-h-screen items-end justify-center px-4 pb-20 pt-4 text-center sm:block sm:p-0">
            <div className="fixed inset-0 transition-opacity">
              <div className="absolute inset-0 bg-gray-500 opacity-75"></div>
            </div>
            <div className="inline-block transform overflow-hidden rounded-lg bg-white px-4 pb-4 pt-5 text-left align-bottom shadow-xl transition-all sm:my-8 sm:w-full sm:max-w-lg sm:p-6 sm:align-middle">
              <form onSubmit={handleAddCustomer} className="space-y-4">
                <h3 className="text-lg font-medium leading-6 text-gray-900">
                  Add New Customer
                </h3>
                <input
                  type="text"
                  name="name"
                  placeholder="Name"
                  value={newCustomer.name}
                  onChange={(e) =>
                    setNewCustomer({ ...newCustomer, name: e.target.value })
                  }
                  className="w-full rounded-lg border border-gray-200 px-3 py-2"
                />
                <input
                  type="email"
                  name="email"
                  placeholder="Email"
                  value={newCustomer.email}
                  onChange={(e) =>
                    setNewCustomer({ ...newCustomer, email: e.target.value })
                  }
                  className="w-full rounded-lg border border-gray-200 px-3 py-2"
                />
                <input
                  type="tel"
                  name="phone"
                  placeholder="Phone"
                  value={newCustomer.phone}
                  onChange={(e) =>
                    setNewCustomer({ ...newCustomer, phone: e.target.value })
                  }
                  className="w-full rounded-lg border border-gray-200 px-3 py-2"
                />
                <input
                  type="text"
                  name="company"
                  placeholder="Company"
                  value={newCustomer.company}
                  onChange={(e) =>
                    setNewCustomer({ ...newCustomer, company: e.target.value })
                  }
                  className="w-full rounded-lg border border-gray-200 px-3 py-2"
                />
                <div className="mt-5 sm:mt-6">
                  <button
                    type="submit"
                    className="w-full rounded-lg bg-[#357AFF] px-4 py-2 text-white hover:bg-[#2E69DE]"
                  >
                    Add Customer
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {showMessageModal && (
        <div className="fixed inset-0 z-10 overflow-y-auto">
          <div className="flex min-h-screen items-end justify-center px-4 pb-20 pt-4 text-center sm:block sm:p-0">
            <div className="fixed inset-0 transition-opacity">
              <div className="absolute inset-0 bg-gray-500 opacity-75"></div>
            </div>
            <div className="inline-block transform overflow-hidden rounded-lg bg-white px-4 pb-4 pt-5 text-left align-bottom shadow-xl transition-all sm:my-8 sm:w-full sm:max-w-lg sm:p-6 sm:align-middle">
              <div className="space-y-4">
                <h3 className="text-lg font-medium leading-6 text-gray-900">
                  Generate Message
                </h3>
                <select
                  value={messageType}
                  onChange={(e) => setMessageType(e.target.value)}
                  className="w-full rounded-lg border border-gray-200 px-3 py-2"
                >
                  <option value="followUp">Follow-up</option>
                  <option value="introduction">Introduction</option>
                  <option value="meeting">Meeting Request</option>
                  <option value="thank">Thank You</option>
                </select>
                <button
                  onClick={handleGenerateMessage}
                  disabled={messageLoading}
                  className="w-full rounded-lg bg-[#357AFF] px-4 py-2 text-white hover:bg-[#2E69DE]"
                >
                  {messageLoading ? "Generating..." : "Generate Message"}
                </button>
                {generatedMessage && (
                  <div className="mt-4">
                    <textarea
                      value={generatedMessage}
                      onChange={(e) => setGeneratedMessage(e.target.value)}
                      className="h-40 w-full rounded-lg border border-gray-200 p-2"
                    />
                  </div>
                )}
                <div className="mt-5 sm:mt-6">
                  <button
                    onClick={() => setShowMessageModal(false)}
                    className="w-full rounded-lg border border-[#357AFF] px-4 py-2 text-[#357AFF] hover:bg-[#357AFF] hover:text-white"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default MainComponent;