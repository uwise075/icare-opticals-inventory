
import { useEffect, useState } from "react";
import {
  LayoutDashboard, Package, Users, Search, Plus, Pencil,
  Trash2, LogOut, AlertTriangle, X, Phone, Receipt,
  ShoppingCart, Minus, Trash, CheckCircle
} from "lucide-react";

import Login from "./Login";
import BillReceipt from "./Receipt";
import api from "./api";
import "./App.css";

const emptyForm = {
  name: "", brand: "", category: "", barcode: "",
  price: "", stock: "", min_stock: "5",
};

const emptyCustomerForm = {
  name: "", phone: "", address: "", email: "",
};

function App() {
  const [account, setAccount] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("icare_account")) || null;
    } catch {
      return null;
    }
  });

  const [activePage, setActivePage] = useState("dashboard");
  const [products, setProducts] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [bills, setBills] = useState([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const [showCustomerForm, setShowCustomerForm] = useState(false);
  const [editingCustomerId, setEditingCustomerId] = useState(null);
  const [customerForm, setCustomerForm] = useState(emptyCustomerForm);
  const [customerSearch, setCustomerSearch] = useState("");
  const [customerLoading, setCustomerLoading] = useState(false);

  // BILLING STATE
  const [billSearch, setBillSearch] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState("");
  const [cart, setCart] = useState([]);
  const [discount, setDiscount] = useState("0");
  const [billSaving, setBillSaving] = useState(false);
  const [lastBill, setLastBill] = useState(null);

  // RECEIPT STATE
  const [selectedBill, setSelectedBill] = useState(null);
  const [billDetailLoading, setBillDetailLoading] = useState(false);

  const isAdmin = account?.role === "admin";
  const isShopOwner = account?.role === "user";
  const canManageProducts = isShopOwner;
  const canManageCustomers = isShopOwner;

  useEffect(() => {
    if (account?.token) {
      loadProducts();

      if (
        activePage === "customers" ||
        activePage === "billing" ||
        activePage === "dashboard"
      ) {
        loadCustomers();
      }

      if (activePage === "bill-history") {
        loadBills();
      }
    }
  }, [account, activePage]);

  async function loadProducts() {
    setLoading(true);
    setError("");

    try {
      const response = await api.get("products/");
      setProducts(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      setError(err.response?.data?.detail || "Cannot load products.");
    } finally {
      setLoading(false);
    }
  }

  async function loadCustomers() {
    setCustomerLoading(true);

    try {
      const response = await api.get("customers/");
      setCustomers(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      alert(err.response?.data?.detail || "Cannot load customers.");
    } finally {
      setCustomerLoading(false);
    }
  }

  async function loadBills() {
    try {
      const response = await api.get("bills/");
      setBills(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      alert(err.response?.data?.detail || "Cannot load bills.");
    }
  }

  function handleLogin(loginAccount) {
    localStorage.setItem("icare_account", JSON.stringify(loginAccount));
    setAccount(loginAccount);
  }

  function handleLogout() {
    localStorage.removeItem("icare_account");
    setAccount(null);
    setProducts([]);
    setCustomers([]);
    setBills([]);
    setCart([]);
    setSelectedBill(null);
    setLastBill(null);
    setActivePage("dashboard");
  }

  // PRODUCT FUNCTIONS

  function openAddForm() {
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(true);
  }

  function openEditForm(product) {
    setEditingId(product.id);
    setForm({
      name: product.name || "",
      brand: product.brand || "",
      category: product.category || "",
      barcode: product.barcode || "",
      price: product.price ?? "",
      stock: product.stock ?? "",
      min_stock: product.min_stock ?? 5,
    });
    setShowForm(true);
  }

  function handleChange(event) {
    const { name, value } = event.target;
    setForm(previous => ({ ...previous, [name]: value }));
  }

  async function saveProduct(event) {
    event.preventDefault();
    if (!canManageProducts) return;

    if (
      !form.name.trim() || !form.brand.trim() ||
      !form.category.trim() || !form.barcode.trim() ||
      form.price === "" || form.stock === ""
    ) {
      alert("Please fill all required fields.");
      return;
    }

    const price = Number(form.price);
    const stock = Number(form.stock);
    const minStock = Number(form.min_stock);

    if (
      !Number.isFinite(price) || price < 0 ||
      !Number.isInteger(stock) || stock < 0 ||
      !Number.isInteger(minStock) || minStock < 0
    ) {
      alert("Enter valid price and stock numbers.");
      return;
    }

    const productData = {
      name: form.name.trim(),
      brand: form.brand.trim(),
      category: form.category.trim(),
      barcode: form.barcode.trim(),
      price,
      stock,
      min_stock: minStock,
    };

    try {
      if (editingId) {
        await api.patch(`products/${editingId}/`, productData);
        alert("Product updated successfully.");
      } else {
        await api.post("products/", productData);
        alert("Product added successfully.");
      }

      setShowForm(false);
      setEditingId(null);
      setForm(emptyForm);
      await loadProducts();
    } catch (err) {
      alert(
        err.response?.data?.barcode?.[0] ||
        err.response?.data?.detail ||
        "Could not save product."
      );
    }
  }

  async function deleteProduct(id) {
    if (!canManageProducts) return;

    if (!window.confirm("Are you sure you want to delete this product?")) {
      return;
    }

    try {
      await api.delete(`products/${id}/`);
      await loadProducts();
      alert("Product deleted successfully.");
    } catch {
      alert("Could not delete product.");
    }
  }

  // CUSTOMER FUNCTIONS

  function openAddCustomerForm() {
    setEditingCustomerId(null);
    setCustomerForm(emptyCustomerForm);
    setShowCustomerForm(true);
  }

  function openEditCustomerForm(customer) {
    setEditingCustomerId(customer.id);
    setCustomerForm({
      name: customer.name || "",
      phone: customer.phone || "",
      address: customer.address || "",
      email: customer.email || "",
    });
    setShowCustomerForm(true);
  }

  function handleCustomerChange(event) {
    const { name, value } = event.target;
    setCustomerForm(previous => ({ ...previous, [name]: value }));
  }

  async function saveCustomer(event) {
    event.preventDefault();
    if (!canManageCustomers) return;

    if (!customerForm.name.trim() || !customerForm.phone.trim()) {
      alert("Customer name and phone number are required.");
      return;
    }

    const customerData = {
      name: customerForm.name.trim(),
      phone: customerForm.phone.trim(),
      address: customerForm.address.trim(),
      email: customerForm.email.trim(),
    };

    try {
      let response;

      if (editingCustomerId) {
        response = await api.patch(
          `customers/${editingCustomerId}/`,
          customerData
        );
        alert("Customer updated successfully.");
      } else {
        response = await api.post("customers/", customerData);
        alert("Customer added successfully.");
      }

      setShowCustomerForm(false);
      setEditingCustomerId(null);
      setCustomerForm(emptyCustomerForm);
      await loadCustomers();

      if (!editingCustomerId && activePage === "billing") {
        setSelectedCustomer(String(response.data.id));
      }
    } catch (err) {
      alert(
        err.response?.data?.phone?.[0] ||
        err.response?.data?.detail ||
        "Could not save customer."
      );
    }
  }

  async function deleteCustomer(id) {
    if (!canManageCustomers) return;

    if (!window.confirm("Are you sure you want to delete this customer?")) {
      return;
    }

    try {
      await api.delete(`customers/${id}/`);
      await loadCustomers();
      alert("Customer deleted successfully.");
    } catch {
      alert("Could not delete customer.");
    }
  }

  // BILLING FUNCTIONS

  function addToCart(product) {
    if (Number(product.stock) <= 0) {
      alert("This product is out of stock.");
      return;
    }

    setCart(previous => {
      const existing = previous.find(
        item => item.product_id === product.id
      );

      if (existing) {
        if (existing.quantity >= Number(product.stock)) {
          alert("Not enough stock available.");
          return previous;
        }

        return previous.map(item =>
          item.product_id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      return [
        ...previous,
        {
          product_id: product.id,
          name: product.name,
          barcode: product.barcode,
          price: Number(product.price),
          quantity: 1,
          stock: Number(product.stock),
        },
      ];
    });
  }

  function changeQuantity(productId, amount) {
    setCart(previous =>
      previous.map(item => {
        if (item.product_id !== productId) return item;

        const next = item.quantity + amount;

        if (next < 1 || next > item.stock) return item;

        return { ...item, quantity: next };
      })
    );
  }

  function removeFromCart(productId) {
    setCart(previous =>
      previous.filter(item => item.product_id !== productId)
    );
  }

  const subtotal = cart.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

  const discountAmount = Number(discount || 0);
  const grandTotal = subtotal - discountAmount;

  const matchingProducts = products.filter(product => {
    const text = billSearch.toLowerCase();

    return (
      product.name?.toLowerCase().includes(text) ||
      product.barcode?.toLowerCase().includes(text) ||
      product.brand?.toLowerCase().includes(text)
    );
  });

  async function createBill() {
    if (!cart.length) {
      alert("Please add at least one product.");
      return;
    }

    if (!selectedCustomer) {
      alert("Please select a customer.");
      return;
    }

    if (
      !Number.isFinite(discountAmount) ||
      discountAmount < 0 ||
      discountAmount > subtotal
    ) {
      alert("Please enter a valid discount.");
      return;
    }

    const billData = {
      customer_id: Number(selectedCustomer),
      discount: discountAmount.toFixed(2),
      items: cart.map(item => ({
        product_id: item.product_id,
        quantity: item.quantity,
      })),
    };

    setBillSaving(true);

    try {
      const response = await api.post("bills/", billData);

      setLastBill(response.data);

      // Show the newly created receipt
      setSelectedBill(response.data);

      setCart([]);
      setSelectedCustomer("");
      setDiscount("0");
      setBillSearch("");

      await loadProducts();
      await loadCustomers();

      alert(`Bill ${response.data.bill_number} created successfully!`);
    } catch (err) {
      alert(
        err.response?.data?.detail ||
        err.response?.data?.error ||
        "Could not create bill. Check stock and try again."
      );
    } finally {
      setBillSaving(false);
    }
  }

  // RECEIPT FUNCTIONS

  async function openBillForPrint(billId) {
    setBillDetailLoading(true);

    try {
      const response = await api.get(`bills/${billId}/`);
      setSelectedBill(response.data);
    } catch (err) {
      alert(
        err.response?.data?.detail ||
        "Could not load bill details."
      );
    } finally {
      setBillDetailLoading(false);
    }
  }

  function printBill() {
    window.print();
  }

  // FILTERS AND DASHBOARD

  const filteredProducts = products.filter(product => {
    const text = search.toLowerCase();

    return (
      product.name?.toLowerCase().includes(text) ||
      product.brand?.toLowerCase().includes(text) ||
      product.category?.toLowerCase().includes(text) ||
      product.barcode?.toLowerCase().includes(text)
    );
  });

  const filteredCustomers = customers.filter(customer => {
    const text = customerSearch.toLowerCase();

    return (
      customer.name?.toLowerCase().includes(text) ||
      customer.phone?.toLowerCase().includes(text) ||
      customer.email?.toLowerCase().includes(text)
    );
  });

  const totalProducts = products.length;

  const totalStock = products.reduce(
    (total, product) => total + Number(product.stock || 0),
    0
  );

  const lowStockProducts = products.filter(
    product => Number(product.stock) <= Number(product.min_stock)
  );

  const pageTitle = {
    dashboard: "Dashboard",
    products: "Products",
    customers: "Customers",
    billing: "New Bill",
    "bill-history": "Bill History",
  }[activePage] || "Dashboard";

  if (!account) return <Login onLogin={handleLogin} />;

  return (
    <div className="app-container">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-logo">IC</div>
          <div>
            <h2>I Care Opticals</h2>
            <small>Inventory System</small>
          </div>
        </div>

        <nav className="sidebar-nav">
          {[
            ["dashboard", LayoutDashboard, "Dashboard"],
            ["products", Package, "Products"],
            ["customers", Users, "Customers"],
            ["billing", ShoppingCart, "Billing"],
            ["bill-history", Receipt, "Bill History"],
          ].map(([page, Icon, label]) => (
            <div
              key={page}
              className={`nav-item ${activePage === page ? "active" : ""}`}
              onClick={() => setActivePage(page)}
            >
              <Icon size={19} />
              {label}
            </div>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <p>{isAdmin ? "Super Admin" : "Shop Owner"}</p>
          <small>{account.username}</small>
          <button className="logout-button" onClick={handleLogout}>
            <LogOut size={17} /> Logout
          </button>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <h1>{pageTitle}</h1>
            <p>
              {activePage === "billing"
                ? "Create a customer bill and update stock."
                : activePage === "bill-history"
                ? "View your saved sales bills."
                : activePage === "customers"
                ? "Manage your optical shop customers."
                : activePage === "products"
                ? "Manage your optical products."
                : "Manage your optical shop inventory."}
            </p>
          </div>

          <div className="user-info">
            <span>{account.username}</span>
            <span className="role-label">
              {isAdmin ? "Super Admin" : "Shop Owner"}
            </span>
          </div>
        </header>

        {/* DASHBOARD */}

        {activePage === "dashboard" && (
          <>
            {error && (
              <div className="error-message">
                <AlertTriangle size={18} />
                {error}
                <button onClick={loadProducts}>Retry</button>
              </div>
            )}

            <section className="stats-grid">
              <div className="stat-card">
                <div className="stat-icon"><Package size={22} /></div>
                <p>Total Products</p>
                <h2>{totalProducts}</h2>
              </div>

              <div className="stat-card">
                <div className="stat-icon"><LayoutDashboard size={22} /></div>
                <p>Total Stock</p>
                <h2>{totalStock}</h2>
              </div>

              <div className="stat-card">
                <div className="stat-icon warning"><AlertTriangle size={22} /></div>
                <p>Low Stock Products</p>
                <h2>{lowStockProducts.length}</h2>
              </div>

              <div className="stat-card">
                <div className="stat-icon"><Users size={22} /></div>
                <p>Total Customers</p>
                <h2>{customers.length}</h2>
              </div>
            </section>

            <section className="products-section">
              <div className="section-heading">
                <div>
                  <h2>Welcome to I Care Opticals</h2>
                  <p>Use the sidebar to manage your optical shop.</p>
                </div>

                <button
                  className="primary-button"
                  onClick={() => setActivePage("billing")}
                >
                  <ShoppingCart size={18} /> Create New Bill
                </button>
              </div>
            </section>
          </>
        )}

        {/* PRODUCTS */}

        {activePage === "products" && (
          <section className="products-section">
            <div className="section-heading">
              <div>
                <h2>Products</h2>
                <p>View and manage your optical products.</p>
              </div>

              {canManageProducts && (
                <button className="primary-button" onClick={openAddForm}>
                  <Plus size={18} /> Add Product
                </button>
              )}
            </div>

            <div className="search-box">
              <Search size={18} />
              <input
                placeholder="Search by product, brand or barcode..."
                value={search}
                onChange={event => setSearch(event.target.value)}
              />
            </div>

            {loading ? (
              <p className="loading-text">Loading products...</p>
            ) : (
              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      <th>Product Name</th>
                      <th>Brand</th>
                      <th>Category</th>
                      <th>Barcode</th>
                      <th>Price</th>
                      <th>Stock</th>
                      {canManageProducts && <th>Actions</th>}
                    </tr>
                  </thead>

                  <tbody>
                    {filteredProducts.length === 0 ? (
                      <tr>
                        <td
                          colSpan={canManageProducts ? 7 : 6}
                          className="empty-row"
                        >
                          No products found.
                        </td>
                      </tr>
                    ) : (
                      filteredProducts.map(product => (
                        <tr key={product.id}>
                          <td>{product.name}</td>
                          <td>{product.brand}</td>
                          <td>{product.category}</td>
                          <td>{product.barcode}</td>
                          <td>₹{Number(product.price).toFixed(2)}</td>
                          <td>
                            <span
                              className={
                                Number(product.stock) <= Number(product.min_stock)
                                  ? "stock-badge low"
                                  : "stock-badge"
                              }
                            >
                              {product.stock}
                            </span>
                          </td>

                          {canManageProducts && (
                            <td>
                              <div className="action-buttons">
                                <button
                                  className="icon-button edit"
                                  onClick={() => openEditForm(product)}
                                >
                                  <Pencil size={16} />
                                </button>

                                <button
                                  className="icon-button delete"
                                  onClick={() => deleteProduct(product.id)}
                                >
                                  <Trash2 size={16} />
                                </button>
                              </div>
                            </td>
                          )}
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* CUSTOMERS */}

        {activePage === "customers" && (
          <section className="products-section">
            <div className="section-heading">
              <div>
                <h2>Customers</h2>
                <p>View and manage your customers.</p>
              </div>

              {canManageCustomers && (
                <button className="primary-button" onClick={openAddCustomerForm}>
                  <Plus size={18} /> Add Customer
                </button>
              )}
            </div>

            <div className="search-box">
              <Search size={18} />
              <input
                placeholder="Search by customer name, phone or email..."
                value={customerSearch}
                onChange={event => setCustomerSearch(event.target.value)}
              />
            </div>

            {customerLoading ? (
              <p className="loading-text">Loading customers...</p>
            ) : (
              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      <th>Customer Name</th>
                      <th>Phone</th>
                      <th>Email</th>
                      <th>Address</th>
                      {canManageCustomers && <th>Actions</th>}
                    </tr>
                  </thead>

                  <tbody>
                    {filteredCustomers.length === 0 ? (
                      <tr>
                        <td
                          colSpan={canManageCustomers ? 5 : 4}
                          className="empty-row"
                        >
                          No customers found.
                        </td>
                      </tr>
                    ) : (
                      filteredCustomers.map(customer => (
                        <tr key={customer.id}>
                          <td>{customer.name}</td>
                          <td>
                            <Phone size={14} style={{ marginRight: 5 }} />
                            {customer.phone}
                          </td>
                          <td>{customer.email || "-"}</td>
                          <td>{customer.address || "-"}</td>

                          {canManageCustomers && (
                            <td>
                              <div className="action-buttons">
                                <button
                                  className="icon-button edit"
                                  onClick={() => openEditCustomerForm(customer)}
                                >
                                  <Pencil size={16} />
                                </button>

                                <button
                                  className="icon-button delete"
                                  onClick={() => deleteCustomer(customer.id)}
                                >
                                  <Trash2 size={16} />
                                </button>
                              </div>
                            </td>
                          )}
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* BILLING PAGE */}

        {activePage === "billing" && canManageCustomers && (
          <section className="products-section billing-page">
            <div className="section-heading">
              <div>
                <h2>Create New Bill</h2>
                <p>Select a customer and add products.</p>
              </div>
            </div>

            <div className="billing-customer">
              <label>Select Customer *</label>

              <div className="billing-customer-row">
                <select
                  value={selectedCustomer}
                  onChange={event => setSelectedCustomer(event.target.value)}
                >
                  <option value="">Choose customer</option>

                  {customers.map(customer => (
                    <option key={customer.id} value={customer.id}>
                      {customer.name} — {customer.phone}
                    </option>
                  ))}
                </select>

                <button className="primary-button" onClick={openAddCustomerForm}>
                  <Plus size={16} /> New Customer
                </button>
              </div>
            </div>

            <div className="billing-layout">
              <div className="billing-products">
                <h3>Search Products</h3>

                <div className="search-box">
                  <Search size={18} />
                  <input
                    placeholder="Search product name or barcode..."
                    value={billSearch}
                    onChange={event => setBillSearch(event.target.value)}
                  />
                </div>

                <div className="billing-product-list">
                  {matchingProducts.map(product => (
                    <div className="billing-product" key={product.id}>
                      <div>
                        <strong>{product.name}</strong>
                        <small>
                          {product.barcode} · Stock: {product.stock}
                        </small>
                        <b>₹{Number(product.price).toFixed(2)}</b>
                      </div>

                      <button
                        className="primary-button"
                        disabled={Number(product.stock) <= 0}
                        onClick={() => addToCart(product)}
                      >
                        <Plus size={16} /> Add
                      </button>
                    </div>
                  ))}

                  {matchingProducts.length === 0 && (
                    <p>No matching products.</p>
                  )}
                </div>
              </div>

              <div className="billing-cart">
                <h3><ShoppingCart size={19} /> Current Bill</h3>

                {cart.length === 0 ? (
                  <p className="empty-row">No products added yet.</p>
                ) : (
                  cart.map(item => (
                    <div className="cart-item" key={item.product_id}>
                      <div className="cart-item-info">
                        <strong>{item.name}</strong>
                        <small>₹{item.price.toFixed(2)} each</small>
                      </div>

                      <div className="quantity-control">
                        <button onClick={() => changeQuantity(item.product_id, -1)}>
                          <Minus size={14} />
                        </button>

                        <span>{item.quantity}</span>

                        <button onClick={() => changeQuantity(item.product_id, 1)}>
                          <Plus size={14} />
                        </button>
                      </div>

                      <strong>
                        ₹{(item.price * item.quantity).toFixed(2)}
                      </strong>

                      <button
                        className="icon-button delete"
                        onClick={() => removeFromCart(item.product_id)}
                      >
                        <Trash size={16} />
                      </button>
                    </div>
                  ))
                )}

                <div className="bill-totals">
                  <div>
                    <span>Subtotal</span>
                    <strong>₹{subtotal.toFixed(2)}</strong>
                  </div>

                  <div className="discount-row">
                    <label htmlFor="bill-discount">Discount (₹)</label>
                    <input
                      id="bill-discount"
                      type="number"
                      min="0"
                      max={subtotal}
                      step="0.01"
                      value={discount}
                      onChange={event => setDiscount(event.target.value)}
                    />
                  </div>

                  <div className="grand-total">
                    <span>Grand Total</span>
                    <strong>₹{grandTotal.toFixed(2)}</strong>
                  </div>
                </div>

                <button
                  className="primary-button create-bill-button"
                  disabled={billSaving || cart.length === 0}
                  onClick={createBill}
                >
                  <Receipt size={18} />
                  {billSaving ? "Saving Bill..." : "Save Bill"}
                </button>
              </div>
            </div>

            {lastBill && (
              <div className="success-message">
                <CheckCircle size={20} />
                Last saved bill: <strong>{lastBill.bill_number}</strong>
                — ₹{lastBill.grand_total}
              </div>
            )}
          </section>
        )}

        {/* BILL HISTORY */}

        {activePage === "bill-history" && (
          <section className="products-section">
            <div className="section-heading">
              <div>
                <h2>Bill History</h2>
                <p>Previously saved bills.</p>
              </div>

              <button
                className="primary-button"
                onClick={() => setActivePage("billing")}
              >
                <Plus size={18} /> New Bill
              </button>
            </div>

            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>Bill Number</th>
                    <th>Customer</th>
                    <th>Phone</th>
                    <th>Subtotal</th>
                    <th>Discount</th>
                    <th>Total</th>
                    <th>Date</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {bills.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="empty-row">
                        No bills found.
                      </td>
                    </tr>
                  ) : (
                    bills.map(bill => (
                      <tr key={bill.id}>
                        <td>{bill.bill_number}</td>
                        <td>{bill.customer_name}</td>
                        <td>{bill.customer_phone}</td>
                        <td>₹{bill.subtotal}</td>
                        <td>₹{bill.discount}</td>
                        <td><strong>₹{bill.grand_total}</strong></td>
                        <td>
                          {new Date(bill.created_at).toLocaleString("en-IN")}
                        </td>
                        <td>
                          <button
                            className="primary-button"
                            onClick={() => openBillForPrint(bill.id)}
                          >
                            Print
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* RECEIPT PREVIEW */}

        {selectedBill && (
          <section className="products-section receipt-preview-section">
            <div className="section-heading">
              <div>
                <h2>Bill Receipt</h2>
                <p>{selectedBill.bill_number}</p>
              </div>

              <div className="action-buttons">
                <button
                  className="primary-button"
                  onClick={printBill}
                >
                  Print Receipt
                </button>

                <button
                  className="cancel-button"
                  onClick={() => setSelectedBill(null)}
                >
                  Close
                </button>
              </div>
            </div>

            <BillReceipt bill={selectedBill} />
          </section>
        )}

        {billDetailLoading && (
          <p className="loading-text">Loading bill details...</p>
        )}
      </main>

      {/* PRODUCT MODAL */}

      {showForm && canManageProducts && (
        <div className="modal-overlay">
          <div className="product-modal">
            <div className="modal-heading">
              <div>
                <h2>{editingId ? "Edit Product" : "Add New Product"}</h2>
                <p>Enter the product information below.</p>
              </div>

              <button
                className="close-button"
                onClick={() => setShowForm(false)}
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={saveProduct}>
              <label>Product Name *</label>
              <input name="name" value={form.name} onChange={handleChange} required />

              <label>Brand *</label>
              <input name="brand" value={form.brand} onChange={handleChange} required />

              <label>Category *</label>
              <input name="category" value={form.category} onChange={handleChange} required />

              <label>Barcode *</label>
              <input name="barcode" value={form.barcode} onChange={handleChange} required />

              <div className="form-row">
                <div>
                  <label>Price (₹) *</label>
                  <input
                    type="number"
                    name="price"
                    min="0"
                    step="0.01"
                    value={form.price}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div>
                  <label>Stock Quantity *</label>
                  <input
                    type="number"
                    name="stock"
                    min="0"
                    step="1"
                    value={form.stock}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              <label>Minimum Stock Alert</label>
              <input
                type="number"
                name="min_stock"
                min="0"
                value={form.min_stock}
                onChange={handleChange}
              />

              <div className="modal-actions">
                <button
                  type="button"
                  className="cancel-button"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>

                <button type="submit" className="primary-button">
                  {editingId ? "Update Product" : "Save Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CUSTOMER MODAL */}

      {showCustomerForm && canManageCustomers && (
        <div className="modal-overlay">
          <div className="product-modal">
            <div className="modal-heading">
              <div>
                <h2>
                  {editingCustomerId ? "Edit Customer" : "Add New Customer"}
                </h2>
                <p>Enter the customer information below.</p>
              </div>

              <button
                className="close-button"
                onClick={() => setShowCustomerForm(false)}
              >
                <X size={21} />
              </button>
            </div>

            <form onSubmit={saveCustomer}>
              <label>Customer Name *</label>
              <input
                name="name"
                value={customerForm.name}
                onChange={handleCustomerChange}
                required
              />

              <label>Phone Number *</label>
              <input
                type="tel"
                name="phone"
                value={customerForm.phone}
                onChange={handleCustomerChange}
                required
              />

              <label>Email Address (Optional)</label>
              <input
                type="email"
                name="email"
                value={customerForm.email}
                onChange={handleCustomerChange}
              />

              <label>Address (Optional)</label>
              <textarea
                name="address"
                value={customerForm.address}
                onChange={handleCustomerChange}
                rows="3"
              />

              <div className="modal-actions">
                <button
                  type="button"
                  className="cancel-button"
                  onClick={() => setShowCustomerForm(false)}
                >
                  Cancel
                </button>

                <button type="submit" className="primary-button">
                  {editingCustomerId ? "Update Customer" : "Save Customer"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
