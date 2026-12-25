
import { useEffect, useState } from "react";
import {
  LayoutDashboard, Package, ArrowLeftRight, ScanBarcode,
  AlertTriangle, BarChart3, Settings, Search, Bell,
  Plus, TrendingUp, Glasses, X, Trash2, Boxes, LogOut, Pencil
} from "lucide-react";
import Login from "./Login";
import api from "./api";
import "./App.css";

const emptyForm = {
  name: "", brand: "", category: "Frames",
  barcode: "", price: "", stock: "", minStock: 5
};

export default function App() {
  const [account, setAccount] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("icare_account"));
    } catch {
      return null;
    }
  });

  const [page, setPage] = useState("Dashboard");
  const [products, setProducts] = useState([]);
  const [movements, setMovements] = useState([]);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [barcode, setBarcode] = useState("");
  const [scanResult, setScanResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const isAdmin = account?.role === "admin";

  function handleLogin(data) {
    localStorage.setItem("icare_account", JSON.stringify(data));
    setAccount(data);
    setPage("Dashboard");
  }

  function handleLogout() {
    localStorage.removeItem("icare_account");
    setAccount(null);
    setProducts([]);
    setMovements([]);
    setPage("Dashboard");
  }

  async function loadProducts() {
    setLoading(true);
    setError("");

    try {
      const response = await api.get("products/");
      setProducts(response.data);
    } catch (err) {
      setError("Cannot load products. Check Django server.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (account) {
      loadProducts();
    }
  }, [account]);

  if (!account) {
    return <Login onLogin={handleLogin} />;
  }

  const totalUnits = products.reduce(
    (sum, p) => sum + Number(p.stock), 0
  );

  const lowStock = products.filter(
    p => p.stock <= p.min_stock
  ).length;

  const totalValue = products.reduce(
    (sum, p) => sum + p.stock * Number(p.price), 0
  );

  function openAddForm() {
    setEditingId(null);
    setForm({ ...emptyForm });
    setShowForm(true);
  }

  function openEditForm(product) {
    setEditingId(product.id);
    setForm({
      name: product.name,
      brand: product.brand,
      category: product.category,
      barcode: product.barcode,
      price: product.price,
      stock: product.stock,
      minStock: product.min_stock
    });
    setShowForm(true);
  }

  async function saveProduct(e) {
    e.preventDefault();
    if (!isAdmin) return;

    const data = {
      name: form.name.trim(),
      brand: form.brand.trim(),
      category: form.category,
      barcode: form.barcode.trim(),
      price: Number(form.price),
      stock: Number(form.stock),
      min_stock: Number(form.minStock)
    };

    setSaving(true);

    try {
      if (editingId) {
        await api.patch(`products/${editingId}/`, data);
      } else {
        await api.post("products/", data);

        if (data.stock > 0) {
          addMovement(data.name, "Stock IN", data.stock);
        }
      }

      setShowForm(false);
      setForm({ ...emptyForm });
      setEditingId(null);
      await loadProducts();
    } catch (err) {
      alert(JSON.stringify(err.response?.data || "Unable to save product"));
    } finally {
      setSaving(false);
    }
  }

  async function deleteProduct(id) {
    if (!isAdmin) return;

    const product = products.find(p => p.id === id);
    if (!product) return;

    if (!window.confirm(`Delete ${product.name}?`)) return;

    try {
      await api.delete(`products/${id}/`);
      await loadProducts();
    } catch (err) {
      alert("Unable to delete product.");
    }
  }

  function addMovement(name, type, quantity) {
    setMovements(prev => [{
      id: Date.now(),
      product: name,
      type,
      quantity,
      date: new Date().toLocaleString()
    }, ...prev]);
  }

  async function recordMovement(id, type, quantity) {
    if (!isAdmin) return;

    const qty = Number(quantity);
    const product = products.find(p => p.id === Number(id));

    if (!product || !Number.isInteger(qty) || qty <= 0) {
      alert("Enter a valid quantity.");
      return;
    }

    const newStock = type === "Stock IN"
      ? product.stock + qty
      : product.stock - qty;

    if (newStock < 0) {
      alert("Insufficient stock!");
      return;
    }

    try {
      await api.patch(`products/${product.id}/`, {
        stock: newStock
      });

      addMovement(product.name, type, qty);
      await loadProducts();
    } catch (err) {
      alert("Unable to update stock.");
    }
  }

  function scanBarcode(e) {
    e.preventDefault();

    const found = products.find(
      p => p.barcode === barcode.trim()
    );

    setScanResult(found || "not-found");
  }

  const filtered = products.filter(p =>
    `${p.name} ${p.brand} ${p.barcode}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const menu = [
    ["Dashboard", LayoutDashboard],
    ["Products", Package],
    ["Stock Movements", ArrowLeftRight],
    ["Barcode Scanner", ScanBarcode],
    ["Low Stock Alerts", AlertTriangle],
    ["Reports", BarChart3]
  ];

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">
            <Glasses size={25} />
          </div>

          <div>
            <h2>I CARE</h2>
            <span>OPTICALS MANAGEMENT</span>
          </div>
        </div>

        <p className="nav-label">MAIN MENU</p>

        <nav>
          {menu.map(([name, Icon]) => (
            <button
              key={name}
              className={`nav-item ${page === name ? "active" : ""}`}
              onClick={() => setPage(name)}
            >
              <Icon size={19} />
              <span>{name}</span>

              {name === "Low Stock Alerts" && lowStock > 0 &&
                <b className="nav-count">{lowStock}</b>}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          {isAdmin && (
            <button className="nav-item"
              onClick={() => setPage("Settings")}>
              <Settings size={19} />
              <span>Settings</span>
            </button>
          )}

          <div className="profile">
            <div className="avatar">{isAdmin ? "AD" : "US"}</div>

            <div>
              <strong>{account.username}</strong>
              <span>{isAdmin ? "Administrator" : "View Only User"}</span>
            </div>
          </div>

          <button className="nav-item" onClick={handleLogout}>
            <LogOut size={19} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div>
            <div className="breadcrumb">
              I Care Opticals / {page}
            </div>
            <h1>{page}</h1>
          </div>

          <div className="top-actions">
            <span className="date-label">
              {new Date().toLocaleDateString()}
            </span>

            <button className="icon-button">
              <Bell size={20} />
            </button>

            <div className="avatar">
              {isAdmin ? "AD" : "US"}
            </div>
          </div>
        </header>

        {loading && (
          <p>Loading products from database...</p>
        )}

        {error && (
          <div style={{ color: "red", padding: "15px" }}>
            {error}
            <button onClick={loadProducts}> Retry</button>
          </div>
        )}

        {page === "Dashboard" && (
          <section className="content">
            <div className="welcome">
              <div>
                <h2>Welcome back, {account.username} 👋</h2>
                <p>
                  {isAdmin
                    ? "Manage your optical shop inventory."
                    : "View your optical shop inventory."}
                </p>
              </div>

              {isAdmin && (
                <button
                  className="primary-button"
                  onClick={() => {
                    setPage("Products");
                    openAddForm();
                  }}
                >
                  <Plus size={18} /> Add New Product
                </button>
              )}
            </div>

            <div className="stats-grid">
              <Stat
                title="Total Products"
                value={products.length}
                icon={<Package />}
                note="Products registered"
              />

              <Stat
                title="Total Stock Units"
                value={totalUnits}
                icon={<Boxes />}
                note="Units available"
              />

              <Stat
                title="Low Stock Items"
                value={lowStock}
                icon={<AlertTriangle />}
                note="Need restocking"
                warning
              />

              <Stat
                title="Stock Value"
                value={`₹${totalValue.toLocaleString("en-IN")}`}
                icon={<TrendingUp />}
                note="Based on selling price"
              />
            </div>

            <div className="panel">
              <div className="panel-heading">
                <div>
                  <h3>Recent Stock Movements</h3>
                  <p>Latest inventory activity</p>
                </div>

                <button
                  className="text-button"
                  onClick={() => setPage("Stock Movements")}
                >
                  View all
                </button>
              </div>

              <MovementTable movements={movements.slice(0, 5)} />
            </div>

            <div className="panel">
              <div className="panel-heading">
                <div>
                  <h3>Products to Restock</h3>
                  <p>Products at or below minimum stock</p>
                </div>
              </div>

              <ProductTable
                products={products.filter(
                  p => p.stock <= p.min_stock
                )}
                onDelete={isAdmin ? deleteProduct : null}
                onEdit={isAdmin ? openEditForm : null}
              />
            </div>
          </section>
        )}

        {page === "Products" && (
          <section className="content">
            <div className="toolbar">
              <div className="search-box">
                <Search size={18} />

                <input
                  placeholder="Search product, brand or barcode..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
              </div>

              {isAdmin && (
                <button
                  className="primary-button"
                  onClick={openAddForm}
                >
                  <Plus size={18} /> Add Product
                </button>
              )}
            </div>

            <div className="panel">
              <div className="panel-heading">
                <div>
                  <h3>All Products</h3>
                  <p>{products.length} products in inventory</p>
                </div>
              </div>

              <ProductTable
                products={filtered}
                onDelete={isAdmin ? deleteProduct : null}
                onEdit={isAdmin ? openEditForm : null}
              />
            </div>
          </section>
        )}

        {page === "Stock Movements" && (
          <section className="content">
            {isAdmin && (
              <div className="panel">
                <div className="panel-heading">
                  <div>
                    <h3>Record Stock Movement</h3>
                    <p>Incoming and outgoing stock</p>
                  </div>
                </div>

                <MovementForm
                  products={products}
                  onRecord={recordMovement}
                />
              </div>
            )}

            <div className="panel">
              <div className="panel-heading">
                <div>
                  <h3>Movement History</h3>
                  <p>Current session records</p>
                </div>
              </div>

              <MovementTable movements={movements} />
            </div>
          </section>
        )}

        {page === "Barcode Scanner" && (
          <section className="content">
            <div className="panel scanner-panel">
              <ScanBarcode size={48} />

              <h2>Barcode Scanner</h2>

              <p>Click the box, scan with USB scanner and press Enter.</p>

              <form className="barcode-search" onSubmit={scanBarcode}>
                <input
                  autoFocus
                  value={barcode}
                  onChange={e => setBarcode(e.target.value)}
                  placeholder="Scan or type barcode..."
                />

                <button className="primary-button">
                  Find Product
                </button>
              </form>

              {scanResult && (
                <div className="scan-result">
                  {scanResult === "not-found"
                    ? "Product not found."
                    : `${scanResult.name} | ${scanResult.brand} | Stock: ${scanResult.stock}`}
                </div>
              )}

              <p className="scanner-note">
                Laptop camera scanning will be added later.
              </p>
            </div>
          </section>
        )}

        {page === "Low Stock Alerts" && (
          <section className="content">
            <div className="panel">
              <div className="panel-heading">
                <div>
                  <h3>Low Stock Alerts</h3>
                  <p>Items requiring attention</p>
                </div>
              </div>

              <ProductTable
                products={products.filter(
                  p => p.stock <= p.min_stock
                )}
                onDelete={isAdmin ? deleteProduct : null}
                onEdit={isAdmin ? openEditForm : null}
              />
            </div>
          </section>
        )}

        {page === "Reports" && (
          <section className="content">
            <div className="panel">
              <h3>Inventory Summary</h3>

              <p>Total products: {products.length}</p>
              <p>Total stock units: {totalUnits}</p>
              <p>Low stock products: {lowStock}</p>
              <p>Recorded movements this session: {movements.length}</p>
            </div>
          </section>
        )}

        {page === "Settings" && isAdmin && (
          <section className="content">
            <div className="panel">
              <h3>Settings</h3>
              <p>I Care Opticals settings.</p>
            </div>
          </section>
        )}
      </main>

      {showForm && isAdmin && (
        <div
          className="modal-backdrop"
          onClick={() => setShowForm(false)}
        >
          <form
            className="product-form"
            onSubmit={saveProduct}
            onClick={e => e.stopPropagation()}
          >
            <div className="form-heading">
              <div>
                <h2>
                  {editingId ? "Edit Product" : "Add New Product"}
                </h2>

                <p>Enter optical product details</p>
              </div>

              <button
                type="button"
                className="icon-button"
                onClick={() => setShowForm(false)}
              >
                <X />
              </button>
            </div>

            <label>
              Product Name
              <input
                required
                value={form.name}
                onChange={e => setForm({
                  ...form, name: e.target.value
                })}
                placeholder="e.g. Titan Classic Frame"
              />
            </label>

            <label>
              Brand
              <input
                required
                value={form.brand}
                onChange={e => setForm({
                  ...form, brand: e.target.value
                })}
                placeholder="e.g. Titan"
              />
            </label>

            <label>
              Category
              <select
                value={form.category}
                onChange={e => setForm({
                  ...form, category: e.target.value
                })}
              >
                <option>Frames</option>
                <option>Lenses</option>
                <option>Sunglasses</option>
                <option>Contact Lenses</option>
                <option>Accessories</option>
              </select>
            </label>

            <label>
              Barcode
              <input
                required
                value={form.barcode}
                onChange={e => setForm({
                  ...form, barcode: e.target.value
                })}
                placeholder="Enter or scan barcode"
              />
            </label>

            <div className="form-row">
              <label>
                Selling Price (₹)
                <input
                  required
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.price}
                  onChange={e => setForm({
                    ...form, price: e.target.value
                  })}
                />
              </label>

              <label>
                Stock
                <input
                  required
                  type="number"
                  min="0"
                  step="1"
                  value={form.stock}
                  onChange={e => setForm({
                    ...form, stock: e.target.value
                  })}
                />
              </label>
            </div>

            <label>
              Minimum Stock Alert
              <input
                required
                type="number"
                min="0"
                step="1"
                value={form.minStock}
                onChange={e => setForm({
                  ...form, minStock: e.target.value
                })}
              />
            </label>

            <button
              className="primary-button full-button"
              type="submit"
              disabled={saving}
            >
              {editingId ? <Pencil size={18} /> : <Plus size={18} />}

              {saving ? "Saving..." : "Save Product"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

function Stat({ title, value, icon, note, warning }) {
  return (
    <div className="stat-card">
      <div className={`stat-icon ${warning ? "warning" : ""}`}>
        {icon}
      </div>

      <span>{title}</span>
      <strong>{value}</strong>
      <small>{note}</small>
    </div>
  );
}

function ProductTable({ products, onDelete, onEdit }) {
  if (!products.length) {
    return <div className="empty-state">No products found.</div>;
  }

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Product</th>
            <th>Brand</th>
            <th>Category</th>
            <th>Barcode</th>
            <th>Price</th>
            <th>Stock</th>
            <th>Status</th>
            {onDelete && <th>Action</th>}
          </tr>
        </thead>

        <tbody>
          {products.map(p => (
            <tr key={p.id}>
              <td><strong>{p.name}</strong></td>
              <td>{p.brand}</td>
              <td>{p.category}</td>
              <td className="barcode-text">{p.barcode}</td>

              <td>
                ₹{Number(p.price).toLocaleString("en-IN")}
              </td>

              <td><strong>{p.stock}</strong></td>

              <td>
                <span className={`status ${
                  p.stock <= p.min_stock
                    ? "status-low"
                    : "status-good"
                }`}>
                  {p.stock <= p.min_stock
                    ? "Low Stock"
                    : "In Stock"}
                </span>
              </td>

              {onDelete && (
                <td>
                  <button
                    title="Edit Product"
                    className="icon-button"
                    onClick={() => onEdit(p)}
                  >
                    <Pencil size={16} />
                  </button>

                  <button
                    className="delete-button"
                    title="Delete Product"
                    onClick={() => onDelete(p.id)}
                  >
                    <Trash2 size={16} />
                  </button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function MovementTable({ movements }) {
  if (!movements.length) {
    return (
      <div className="empty-state">
        No stock movements recorded yet.
      </div>
    );
  }

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Product</th>
            <th>Movement</th>
            <th>Quantity</th>
            <th>Date & Time</th>
          </tr>
        </thead>

        <tbody>
          {movements.map(m => (
            <tr key={m.id}>
              <td><strong>{m.product}</strong></td>

              <td>
                <span className={`status ${
                  m.type === "Stock IN"
                    ? "status-good"
                    : "status-low"
                }`}>
                  {m.type}
                </span>
              </td>

              <td>{m.quantity}</td>
              <td>{m.date}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function MovementForm({ products, onRecord }) {
  const [productId, setProductId] = useState("");
  const [type, setType] = useState("Stock IN");
  const [quantity, setQuantity] = useState(1);

  const selectedId = productId || products[0]?.id || "";

  return (
    <div className="movement-form">
      <label>
        Product
        <select
          value={selectedId}
          onChange={e => setProductId(e.target.value)}
        >
          {products.map(p => (
            <option key={p.id} value={p.id}>
              {p.name} (Stock: {p.stock})
            </option>
          ))}
        </select>
      </label>

      <label>
        Movement Type
        <select
          value={type}
          onChange={e => setType(e.target.value)}
        >
          <option>Stock IN</option>
          <option>Stock OUT</option>
        </select>
      </label>

      <label>
        Quantity
        <input
          type="number"
          min="1"
          step="1"
          value={quantity}
          onChange={e => setQuantity(e.target.value)}
        />
      </label>

      <button
        className="primary-button"
        disabled={!products.length}
        onClick={() => {
          onRecord(selectedId, type, quantity);
          setQuantity(1);
        }}
      >
        Record Movement
      </button>
    </div>
  );
}
