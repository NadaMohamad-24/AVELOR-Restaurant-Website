
import { useEffect, useState } from "react";
import "./Admin.css";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000";

const API_URL = `${API_BASE_URL}/api/reservations`;

// Display area names
const getAreaName = (area) => {
  if (area === "middle") return "Middle Area";
  if (area === "view") return "View Side";
  return "Not assigned";
};

// Display table shape
const getShapeName = (shape) => {
  if (!shape) return "Not assigned";

  return shape.charAt(0).toUpperCase() + shape.slice(1);
};

function Admin() {
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedReservation, setSelectedReservation] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);
  const [token, setToken] = useState(() => sessionStorage.getItem("avelor_admin_token") || "");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);

  const [menuItems, setMenuItems] = useState([]);
  const [menuLoading, setMenuLoading] = useState(false);
  const [menuError, setMenuError] = useState("");
  const [menuMessage, setMenuMessage] = useState("");
  const [menuSaving, setMenuSaving] = useState(false);
  const [editingMenuId, setEditingMenuId] = useState(null);
  const [menuForm, setMenuForm] = useState({
    name: "", description: "", category: "Main Course",
    price: "", imageUrl: "", isAvailable: true
  });

  // ======================================
  // FETCH ALL RESERVATIONS
  // ======================================


  const handleLogin = async (event) => {
    event.preventDefault();
    setLoginLoading(true);
    setLoginError("");
    try {
      const response = await fetch(`${API_BASE_URL}/api/admin/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await response.json();
      if (!response.ok || !data.success || !data.token) {
        throw new Error(data.message || "Login failed.");
      }
      sessionStorage.setItem("avelor_admin_token", data.token);
      setPassword("");
      setToken(data.token);
    } catch (err) {
      setLoginError(err.message || "Unable to log in.");
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem("avelor_admin_token");
    setToken("");
    setReservations([]);
    setMenuItems([]);
    setSelectedReservation(null);
    resetMenuForm();
  };

  const fetchReservations = async () => {
    if (!token) { setLoading(false); return; }
    setLoading(true);
    setError("");

    try {
      const response = await fetch(API_URL, { headers: { Authorization: `Bearer ${token}` } });
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Failed to load reservations"
        );
      }

      setReservations(data.reservations);

      // Refresh selected reservation if modal is open
      setSelectedReservation((previous) => {
        if (!previous) return null;

        return (
          data.reservations.find(
            (r) => r._id === previous._id
          ) || null
        );
      });

    } catch (err) {
      console.error("Fetch Error:", err);
      setError("Unable to load reservations. Check your backend.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) fetchReservations();
    else {
      setReservations([]);
      setLoading(false);
    }
  }, [token]);

  // ======================================
  // MENU MANAGEMENT
  // ======================================

  const fetchMenuItems = async () => {
    if (!token) return;
    setMenuLoading(true);
    setMenuError("");
    try {
      const response = await fetch(`${API_BASE_URL}/api/admin/menu`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || "Could not load menu items.");
      setMenuItems(data.menuItems || []);
    } catch (err) {
      setMenuError(err.message || "Could not load menu items.");
    } finally {
      setMenuLoading(false);
    }
  };

  useEffect(() => {
    if (token) fetchMenuItems();
    else setMenuItems([]);
  }, [token]);

  const resetMenuForm = () => {
    setEditingMenuId(null);
    setMenuForm({
      name: "", description: "", category: "Main Course",
      price: "", imageUrl: "", isAvailable: true
    });
  };

  const startEditMenuItem = (item) => {
    setEditingMenuId(item._id);
    setMenuForm({
      name: item.name || "",
      description: item.description || "",
      category: item.category || "Main Course",
      price: String(item.price ?? ""),
      imageUrl: item.imageUrl || "",
      isAvailable: item.isAvailable !== false
    });
    setMenuMessage("");
    setMenuError("");
    document.getElementById("menu-management")?.scrollIntoView({ behavior: "smooth" });
  };

  const saveMenuItem = async (event) => {
    event.preventDefault();
    setMenuSaving(true);
    setMenuError("");
    setMenuMessage("");
    const editing = Boolean(editingMenuId);
    try {
      const response = await fetch(
        editing ? `${API_BASE_URL}/api/admin/menu/${editingMenuId}` : `${API_BASE_URL}/api/admin/menu`,
        {
          method: editing ? "PATCH" : "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ ...menuForm, price: Number(menuForm.price) })
        }
      );
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || "Could not save menu item.");
      setMenuMessage(editing ? "Menu item updated successfully." : "Menu item added successfully.");
      resetMenuForm();
      await fetchMenuItems();
    } catch (err) {
      setMenuError(err.message || "Could not save menu item.");
    } finally {
      setMenuSaving(false);
    }
  };

  const deleteMenuItem = async (id) => {
    if (!window.confirm("Delete this menu item permanently?")) return;
    setMenuError("");
    setMenuMessage("");
    try {
      const response = await fetch(`${API_BASE_URL}/api/admin/menu/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || "Could not delete menu item.");
      setMenuItems((previous) => previous.filter((item) => item._id !== id));
      if (editingMenuId === id) resetMenuForm();
      setMenuMessage("Menu item deleted successfully.");
    } catch (err) {
      setMenuError(err.message || "Could not delete menu item.");
    }
  };

  const toggleMenuAvailability = async (item) => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/admin/menu/${item._id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ isAvailable: !item.isAvailable })
      });
      const data = await response.json();
      if (!response.ok || !data.success) throw new Error(data.message || "Could not update availability.");
      setMenuItems((previous) => previous.map((entry) => entry._id === item._id ? data.menuItem : entry));
    } catch (err) {
      setMenuError(err.message || "Could not update availability.");
    }
  };

  // ======================================
  // UPDATE RESERVATION STATUS
  // ======================================

  const updateStatus = async (id, status) => {
    setUpdatingId(id);

    try {
      const response = await fetch(
        `${API_URL}/${id}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ status }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Update failed");
      }

      setReservations((previous) =>
        previous.map((reservation) =>
          reservation._id === id
            ? data.reservation
            : reservation
        )
      );

      setSelectedReservation((previous) =>
        previous?._id === id
          ? data.reservation
          : previous
      );

    } catch (err) {
      alert(err.message || "Could not update reservation.");
      fetchReservations();
    } finally {
      setUpdatingId(null);
    }
  };

  // ======================================
  // DELETE RESERVATION
  // ======================================

  const deleteReservation = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to permanently delete this reservation?"
    );

    if (!confirmed) return;

    setUpdatingId(id);

    try {
      const response = await fetch(`${API_URL}/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Delete failed");
      }

      setReservations((previous) =>
        previous.filter((reservation) => reservation._id !== id)
      );

      setSelectedReservation((previous) =>
        previous?._id === id ? null : previous
      );

    } catch (err) {
      alert(err.message || "Could not delete reservation.");
    } finally {
      setUpdatingId(null);
    }
  };

  // ======================================
  // SEARCH AND FILTER
  // ======================================

  const filteredReservations = reservations.filter((r) => {
    const search = searchTerm.trim().toLowerCase();

    const matchesSearch =
      (r.name || "").toLowerCase().includes(search) ||
      (r.phone || "").toLowerCase().includes(search) ||
      String(r.tableNumber || "").includes(search) ||
      getAreaName(r.area).toLowerCase().includes(search);

    const matchesStatus =
      statusFilter === "all" || r.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  // ======================================
  // DASHBOARD STATISTICS
  // ======================================

  const pending = reservations.filter(
    (r) => r.status === "pending"
  ).length;

  const confirmed = reservations.filter(
    (r) => r.status === "confirmed"
  ).length;

  const cancelled = reservations.filter(
    (r) => r.status === "cancelled"
  ).length;


  if (!token) {
    return (
      <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24, background: "#111", color: "#f5f0e8" }}>
        <form onSubmit={handleLogin} style={{ width: "100%", maxWidth: 400, padding: 36, border: "1px solid #66583f", borderRadius: 12, background: "#191919", boxSizing: "border-box" }}>
          <p style={{ letterSpacing: 4, color: "#c6a96b" }}>AVELOR</p>
          <h1>Admin Login</h1>
          <p style={{ color: "#aaa" }}>Enter your administrator password.</p>
          <input type="password" autoComplete="current-password" value={password}
            onChange={(e) => setPassword(e.target.value)} placeholder="Admin password" required
            style={{ width: "100%", boxSizing: "border-box", padding: 14, margin: "16px 0", borderRadius: 6, border: "1px solid #66583f", background: "#242424", color: "#fff" }} />
          {loginError && <p role="alert" style={{ color: "#ff8b8b" }}>{loginError}</p>}
          <button type="submit" disabled={loginLoading}
            style={{ width: "100%", padding: 14, border: 0, borderRadius: 6, background: "#c6a96b", color: "#171717", fontWeight: 700 }}>
            {loginLoading ? "Signing in..." : "Sign In"}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="admin-page">

      {/* SIDEBAR */}

      <aside className="admin-sidebar">

        <h2>
          AVELOR<span>.</span>
        </h2>

        <p>ADMIN PANEL</p>

        <nav>
          <a href="#dashboard">Dashboard</a>
          <a href="#reservations">Reservations</a>
          <a href="#menu-management">Menu Management</a>
          <a href="/">View Website</a>
        </nav>

      </aside>

      {/* MAIN CONTENT */}

      <main className="admin-main">

        {/* HEADER */}

        <header className="admin-header">

          <div>
            <p>MANAGEMENT</p>
            <h1>Dashboard</h1>
          </div>

          <div style={{ display: "flex", gap: 10 }}>
            <button onClick={fetchReservations} disabled={loading}>
              {loading ? "Loading..." : "Refresh"}
            </button>
            <button onClick={handleLogout}>Log Out</button>
          </div>

        </header>

        {/* STATISTICS */}

        <section className="admin-stats" id="dashboard">

          <div className="stat-card">
            <p>Total Reservations</p>
            <h2>{reservations.length}</h2>
          </div>

          <div className="stat-card">
            <p>Pending</p>
            <h2>{pending}</h2>
          </div>

          <div className="stat-card">
            <p>Confirmed</p>
            <h2>{confirmed}</h2>
          </div>

          <div className="stat-card">
            <p>Cancelled</p>
            <h2>{cancelled}</h2>
          </div>

        </section>

        {/* RESERVATIONS TABLE */}

        <section className="admin-table" id="reservations">

          <div className="reservation-header">

            <h2>Recent Reservations</h2>

            <span>
              {filteredReservations.length} Results
            </span>

          </div>

          {/* SEARCH AND FILTER */}

          <div className="reservation-controls">

            <input
              type="search"
              placeholder="Search name, phone, table or area..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">All Reservations</option>
              <option value="pending">Pending</option>
              <option value="confirmed">Confirmed</option>
              <option value="cancelled">Cancelled</option>
            </select>

          </div>

          {error && (
            <p role="alert" className="admin-error">
              {error}
            </p>
          )}

          {loading ? (

            <p>Loading reservations...</p>

          ) : filteredReservations.length === 0 ? (

            <p>No matching reservations found.</p>

          ) : (

            <div className="table-scroll">

              <table>

                <thead>
                  <tr>
                    <th>Customer</th>
                    <th>Phone</th>
                    <th>Date</th>
                    <th>Time</th>
                    <th>Guests</th>
                    <th>Table</th>
                    <th>Dining Area</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>

                  {filteredReservations.map((r) => (

                    <tr key={r._id}>

                      <td>{r.name}</td>

                      <td>{r.phone}</td>

                      <td>{r.date}</td>

                      <td>{r.time}</td>

                      <td>{r.guests}</td>

                      <td>
                        {r.tableNumber
                          ? `#${r.tableNumber}`
                          : "Not assigned"}
                      </td>

                      <td>
                        {getAreaName(r.area)}
                      </td>

                      <td>
                        <span className={`status ${r.status}`}>
                          {r.status}
                        </span>
                      </td>

                      <td className="reservation-actions">

                        <button
                          className="view-btn"
                          onClick={() => setSelectedReservation(r)}
                        >
                          View Details
                        </button>

                        <select
                          aria-label={`Status for ${r.name}`}
                          value={r.status}
                          disabled={updatingId === r._id}
                          onChange={(e) =>
                            updateStatus(r._id, e.target.value)
                          }
                        >
                          <option value="pending">Pending</option>
                          <option value="confirmed">Confirmed</option>
                          <option value="cancelled">Cancelled</option>
                        </select>

                        <button
                          className="delete-btn"
                          disabled={updatingId === r._id}
                          onClick={() => deleteReservation(r._id)}
                        >
                          Delete
                        </button>

                      </td>

                    </tr>

                  ))}

                </tbody>

              </table>

            </div>

          )}

        </section>


        {/* MENU MANAGEMENT */}
        <section className="admin-table menu-management" id="menu-management">
          <div className="reservation-header">
            <div>
              <p className="menu-eyebrow">RESTAURANT CONTENT</p>
              <h2>Menu Management</h2>
            </div>
            <span>{menuItems.length} Menu Items</span>
          </div>

          <form className="menu-form" onSubmit={saveMenuItem}>
            <h3>{editingMenuId ? "Edit Menu Item" : "Add New Menu Item"}</h3>
            <div className="menu-form-grid">
              <label>
                <span>Dish Name *</span>
                <input value={menuForm.name} onChange={(e) => setMenuForm({ ...menuForm, name: e.target.value })}
                  placeholder="e.g. Grilled Salmon" minLength={2} maxLength={100} required />
              </label>
              <label>
                <span>Category *</span>
                <input value={menuForm.category} onChange={(e) => setMenuForm({ ...menuForm, category: e.target.value })}
                  placeholder="e.g. Main Course" maxLength={60} required />
              </label>
              <label>
                <span>Price (₹) *</span>
                <input type="number" min="0" step="0.01" value={menuForm.price}
                  onChange={(e) => setMenuForm({ ...menuForm, price: e.target.value })}
                  placeholder="e.g. 499" required />
              </label>
              <label>
                <span>Image URL</span>
                <input type="text" value={menuForm.imageUrl}
                  onChange={(e) => setMenuForm({ ...menuForm, imageUrl: e.target.value })}
                  placeholder="/images/menu/dish.webp or https://..." />
              </label>
              <label className="menu-description-field">
                <span>Description</span>
                <textarea value={menuForm.description}
                  onChange={(e) => setMenuForm({ ...menuForm, description: e.target.value })}
                  placeholder="Describe the dish..." maxLength={500} rows={3} />
              </label>
              <label className="menu-availability">
                <input type="checkbox" checked={menuForm.isAvailable}
                  onChange={(e) => setMenuForm({ ...menuForm, isAvailable: e.target.checked })} />
                <span>Available on the public menu</span>
              </label>
            </div>
            <div className="menu-form-actions">
              <button type="submit" disabled={menuSaving}>
                {menuSaving ? "Saving..." : editingMenuId ? "Save Changes" : "Add Menu Item"}
              </button>
              {editingMenuId && <button type="button" className="menu-cancel-btn" onClick={resetMenuForm}>Cancel Edit</button>}
            </div>
          </form>

          {menuMessage && <p className="menu-success" role="status">{menuMessage}</p>}
          {menuError && <p className="admin-error" role="alert">{menuError}</p>}

          <div className="menu-list-heading">
            <h3>Current Menu</h3>
            <button type="button" onClick={fetchMenuItems} disabled={menuLoading}>
              {menuLoading ? "Loading..." : "Refresh Menu"}
            </button>
          </div>

          {menuLoading ? <p>Loading menu items...</p> : menuItems.length === 0 ? (
            <p className="menu-empty">No menu items yet. Add the restaurant's first dish above.</p>
          ) : (
            <div className="menu-admin-grid">
              {menuItems.map((item) => (
                <article className="menu-admin-card" key={item._id}>
                  {item.imageUrl ? <img src={item.imageUrl} alt={item.name} /> :
                    <div className="menu-image-placeholder">AVELOR</div>}
                  <div className="menu-admin-card-content">
                    <div className="menu-card-topline">
                      <span>{item.category}</span>
                      <strong>₹{Number(item.price).toLocaleString("en-IN")}</strong>
                    </div>
                    <h4>{item.name}</h4>
                    <p>{item.description || "No description added."}</p>
                    <span className={`menu-availability-status ${item.isAvailable ? "is-available" : "is-hidden"}`}>
                      {item.isAvailable ? "Visible on website" : "Hidden from website"}
                    </span>
                    <div className="menu-card-actions">
                      <button type="button" onClick={() => startEditMenuItem(item)}>Edit</button>
                      <button type="button" className="menu-toggle-btn" onClick={() => toggleMenuAvailability(item)}>
                        {item.isAvailable ? "Hide" : "Show"}
                      </button>
                      <button type="button" className="delete-btn" onClick={() => deleteMenuItem(item._id)}>Delete</button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* RESERVATION DETAILS MODAL */}


        {selectedReservation && (

          <div
            className="modal-overlay"
            onClick={() => setSelectedReservation(null)}
          >

            <div
              className="reservation-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="reservation-details-title"
              onClick={(e) => e.stopPropagation()}
            >

              <button
                type="button"
                className="modal-close"
                aria-label="Close details"
                onClick={() => setSelectedReservation(null)}
              >
                ×
              </button>

              <p className="modal-eyebrow">
                AVELOR MANAGEMENT
              </p>

              <h2 id="reservation-details-title">
                Reservation Details
              </h2>

              <div className="details-list">

                <div>
                  <span>Customer</span>
                  <strong>{selectedReservation.name}</strong>
                </div>

                <div>
                  <span>Phone</span>
                  <strong>{selectedReservation.phone}</strong>
                </div>

                <div>
                  <span>Date</span>
                  <strong>{selectedReservation.date}</strong>
                </div>

                <div>
                  <span>Time</span>
                  <strong>{selectedReservation.time}</strong>
                </div>

                <div>
                  <span>Guests</span>
                  <strong>{selectedReservation.guests}</strong>
                </div>

                <div>
                  <span>Dining Area</span>
                  <strong>
                    {getAreaName(selectedReservation.area)}
                  </strong>
                </div>

                <div>
                  <span>Table Number</span>
                  <strong>
                    {selectedReservation.tableNumber
                      ? `#${selectedReservation.tableNumber}`
                      : "Not assigned"}
                  </strong>
                </div>

                <div>
                  <span>Table Capacity</span>
                  <strong>
                    {selectedReservation.tableCapacity
                      ? `${selectedReservation.tableCapacity} Guests`
                      : "Not available"}
                  </strong>
                </div>

                <div>
                  <span>Table Shape</span>
                  <strong>
                    {getShapeName(selectedReservation.tableShape)}
                  </strong>
                </div>

                <div>
                  <span>Duration</span>
                  <strong>
                    {selectedReservation.durationMinutes || 120} Minutes
                    {" (2 Hours)"}
                  </strong>
                </div>

                <div>
                  <span>Status</span>
                  <strong className={`status ${selectedReservation.status}`}>
                    {selectedReservation.status}
                  </strong>
                </div>

                <div className="details-notes">
                  <span>Special Requests</span>
                  <p>
                    {selectedReservation.notes ||
                      "No special requests."}
                  </p>
                </div>

              </div>

              <button
                className="modal-done"
                onClick={() => setSelectedReservation(null)}
              >
                Close Details
              </button>

            </div>

          </div>

        )}

      </main>

    </div>
  );
}

export default Admin;
