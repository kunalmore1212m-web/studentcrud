import { useCallback, useEffect, useState } from "react";

function resolveApiUrl(rawUrl) {
  if (!rawUrl) return "/api/students";
  const trimmed = rawUrl.trim().replace(/\/+$/, "");
  if (!trimmed) return "/api/students";
  return trimmed.endsWith("/api/students") ? trimmed : `${trimmed}/api/students`;
}

const API_URL = resolveApiUrl(import.meta.env.VITE_API_URL);
const STATUSES = ["New", "Contacted", "Interested", "Converted", "Lost"];
const SOURCES = ["Website", "Referral", "Social Media", "Advertisement", "Other"];

const emptyForm = {
  name: "",
  email: "",
  phone: "",
  source: "",
  status: "New",
  followUpDate: ""
};

function formatDate(value) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString();
}

function App() {
  const [leads, setLeads] = useState([]);
  const [dashboard, setDashboard] = useState({ totalLeads: 0, statusBreakdown: [] });
  const [todayFollowUps, setTodayFollowUps] = useState([]);
  const [overdueFollowUps, setOverdueFollowUps] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [sourceFilter, setSourceFilter] = useState("");
  const [sortBy, setSortBy] = useState("createdAt");
  const [order, setOrder] = useState("desc");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalLeads, setTotalLeads] = useState(0);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const loadLeads = useCallback(async () => {
    try {
      const params = new URLSearchParams({
        search,
        status: statusFilter,
        source: sourceFilter,
        sortBy,
        order,
        page: String(page),
        limit: "5"
      });
      const response = await fetch(`${API_URL}?${params}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Could not load leads");
      setLeads(data.leads || []);
      setTotalPages(Math.max(1, data.totalPages || 1));
      setTotalLeads(data.totalLeads || 0);
    } catch (err) {
      setError(err.message || "Could not connect to backend.");
    }
  }, [search, statusFilter, sourceFilter, sortBy, order, page]);

  const loadOverview = useCallback(async () => {
    try {
      const [dashboardResponse, todayResponse, overdueResponse] = await Promise.all([
        fetch(`${API_URL}/dashboard`),
        fetch(`${API_URL}/follow-ups/today`),
        fetch(`${API_URL}/follow-ups/overdue`)
      ]);
      const [dashboardData, todayData, overdueData] = await Promise.all([
        dashboardResponse.json(),
        todayResponse.json(),
        overdueResponse.json()
      ]);
      if (!dashboardResponse.ok) throw new Error(dashboardData.message || "Dashboard request failed");
      if (!todayResponse.ok) throw new Error(todayData.message || "Today's follow-ups request failed");
      if (!overdueResponse.ok) throw new Error(overdueData.message || "Overdue follow-ups request failed");
      setDashboard(dashboardData);
      setTodayFollowUps(todayData);
      setOverdueFollowUps(overdueData);
    } catch (err) {
      setError(err.message || "Could not load dashboard information.");
    }
  }, []);

  useEffect(() => {
    loadLeads();
  }, [loadLeads]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  function validateForm() {
    if (!form.name.trim()) return "Please enter the lead name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      return "Please enter a valid email address.";
    }
    if (!/^\d{10}$/.test(form.phone.trim())) {
      return "Phone number must contain exactly 10 digits.";
    }
    if (!form.source) return "Please select a source.";
    return "";
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage("");
    setError("");

    const validationMessage = validateForm();
    if (validationMessage) {
      setError(validationMessage);
      return;
    }

    setLoading(true);
    const method = editingId ? "PUT" : "POST";
    const url = editingId ? `${API_URL}/${editingId}` : API_URL;

    try {
      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          name: form.name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          followUpDate: form.followUpDate || null
        })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Could not save lead");

      setMessage(editingId ? "Lead updated successfully." : "Lead added successfully.");
      setForm(emptyForm);
      setEditingId(null);
      setPage(1);
      await Promise.all([loadOverview(), loadLeads()]);
    } catch (err) {
      setError(err.message || "Could not save lead.");
    } finally {
      setLoading(false);
    }
  }

  function handleEdit(lead) {
    setForm({
      name: lead.name || "",
      email: lead.email || "",
      phone: lead.phone || "",
      source: lead.source || "",
      status: lead.status || "New",
      followUpDate: lead.followUpDate ? new Date(lead.followUpDate).toISOString().slice(0, 10) : ""
    });
    setEditingId(lead._id);
    setMessage("");
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleDelete(id) {
    const confirmed = window.confirm("Are you sure you want to delete this lead? This action cannot be undone.");
    if (!confirmed) return;

    setError("");
    setMessage("");
    try {
      const response = await fetch(`${API_URL}/${id}`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Could not delete lead");
      setMessage("Lead deleted successfully.");
      await Promise.all([loadOverview(), loadLeads()]);
    } catch (err) {
      setError(err.message || "Could not delete lead.");
    }
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(emptyForm);
    setMessage("");
    setError("");
  }

  function changeFilter(setter, value) {
    setter(value);
    setPage(1);
  }

  return (
    <main className="page">
      <header className="header">
        <div className="logo">LM</div>
        <div>
          <h1>Lead Management System</h1>
          <p>Manage leads, track their status and follow-ups</p>
        </div>
      </header>

      <section className="dashboard-grid">
        <article className="stat-card total-card">
          <span className="stat-label">Total Leads</span>
          <strong>{dashboard.totalLeads}</strong>
        </article>
        {STATUSES.map((status) => {
          const item = dashboard.statusBreakdown.find((entry) => entry.status === status);
          return (
            <article className="stat-card" key={status}>
              <span className="stat-label">{status}</span>
              <strong>{item?.count || 0}</strong>
            </article>
          );
        })}
      </section>

      <section className="followup-grid">
        <article className="panel">
          <div className="section-heading">
            <h2>Today's Follow-ups</h2>
            <span className="count-pill">{todayFollowUps.length}</span>
          </div>
          {todayFollowUps.length === 0 ? (
            <p className="empty">No follow-ups scheduled for today.</p>
          ) : (
            <ul className="followup-list">
              {todayFollowUps.map((lead) => (
                <li key={lead._id}>
                  <div><strong>{lead.name}</strong><small>{lead.phone} · {lead.status}</small></div>
                  <span>{formatDate(lead.followUpDate)}</span>
                </li>
              ))}
            </ul>
          )}
        </article>

        <article className="panel">
          <div className="section-heading">
            <h2>Overdue Follow-ups</h2>
            <span className="count-pill overdue-pill">{overdueFollowUps.length}</span>
          </div>
          {overdueFollowUps.length === 0 ? (
            <p className="empty">No overdue follow-ups.</p>
          ) : (
            <ul className="followup-list">
              {overdueFollowUps.map((lead) => (
                <li key={lead._id}>
                  <div><strong>{lead.name}</strong><small>{lead.phone} · {lead.status}</small></div>
                  <span className="overdue-date">{formatDate(lead.followUpDate)}</span>
                </li>
              ))}
            </ul>
          )}
        </article>
      </section>

      <section className="panel">
        <h2>{editingId ? "Update Lead" : "Add New Lead"}</h2>
        <form onSubmit={handleSubmit} className="lead-form">
          <label>
            Lead Name
            <input name="name" value={form.name} onChange={handleChange} placeholder="Enter name" required maxLength="80" />
          </label>
          <label>
            Email Address
            <input name="email" type="email" value={form.email} onChange={handleChange} placeholder="name@example.com" required />
          </label>
          <label>
            Phone Number
            <input name="phone" type="tel" inputMode="numeric" pattern="[0-9]{10}" maxLength="10" value={form.phone} onChange={handleChange} placeholder="10-digit phone number" required />
          </label>
          <label>
            Source
            <select name="source" value={form.source} onChange={handleChange} required>
              <option value="">Select source</option>
              {SOURCES.map((source) => <option key={source} value={source}>{source}</option>)}
            </select>
          </label>
          <label>
            Status
            <select name="status" value={form.status} onChange={handleChange}>
              {STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
            </select>
          </label>
          <label>
            Follow-up Date
            <input name="followUpDate" type="date" value={form.followUpDate} onChange={handleChange} />
          </label>
          <div className="form-actions">
            <button className="primary" type="submit" disabled={loading}>
              {loading ? "Saving..." : editingId ? "Update Lead" : "Add Lead"}
            </button>
            {editingId && <button className="secondary" type="button" onClick={cancelEdit}>Cancel</button>}
          </div>
        </form>
        {message && <p className="message success" role="status">{message}</p>}
        {error && <p className="message error" role="alert">{error}</p>}
      </section>

      <section className="panel">
        <div className="table-heading">
          <div>
            <h2>Lead Records</h2>
            <span>{totalLeads} matching lead(s)</span>
          </div>
          <input
            className="search-input"
            type="search"
            placeholder="Search name, email or phone..."
            value={search}
            onChange={(event) => changeFilter(setSearch, event.target.value)}
          />
        </div>

        <div className="filters">
          <label>
            Status
            <select value={statusFilter} onChange={(event) => changeFilter(setStatusFilter, event.target.value)}>
              <option value="">All statuses</option>
              {STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
            </select>
          </label>
          <label>
            Source
            <select value={sourceFilter} onChange={(event) => changeFilter(setSourceFilter, event.target.value)}>
              <option value="">All sources</option>
              {SOURCES.map((source) => <option key={source} value={source}>{source}</option>)}
            </select>
          </label>
          <label>
            Sort by
            <select value={sortBy} onChange={(event) => changeFilter(setSortBy, event.target.value)}>
              <option value="createdAt">Date created</option>
              <option value="name">Name</option>
              <option value="followUpDate">Follow-up date</option>
              <option value="status">Status</option>
            </select>
          </label>
          <label>
            Order
            <select value={order} onChange={(event) => changeFilter(setOrder, event.target.value)}>
              <option value="desc">Descending</option>
              <option value="asc">Ascending</option>
            </select>
          </label>
        </div>

        {leads.length === 0 ? (
          <p className="empty">No matching leads found. Add a lead or change your filters.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Source</th>
                  <th>Status</th>
                  <th>Follow-up</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {leads.map((lead) => (
                  <tr key={lead._id}>
                    <td>{lead.name}</td>
                    <td>{lead.email}</td>
                    <td>{lead.phone}</td>
                    <td>{lead.source}</td>
                    <td><span className={`status status-${lead.status.toLowerCase()}`}>{lead.status}</span></td>
                    <td>{formatDate(lead.followUpDate)}</td>
                    <td className="actions">
                      <button className="edit" type="button" onClick={() => handleEdit(lead)}>Edit</button>
                      <button className="delete" type="button" onClick={() => handleDelete(lead._id)}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="pagination">
          <button className="secondary" type="button" disabled={page <= 1} onClick={() => setPage((current) => current - 1)}>Previous</button>
          <span>Page {page} of {totalPages}</span>
          <button className="secondary" type="button" disabled={page >= totalPages} onClick={() => setPage((current) => current + 1)}>Next</button>
        </div>
      </section>

  
    </main>
  );
}

export default App;

