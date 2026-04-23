import { useState, useEffect, useCallback } from "react";

// ─── PERSISTENT DB LAYER ────────────────────────────────────────────────────
const DB = {
  async get(key) {
    try { const r = await window.storage.get(key, true); return r ? JSON.parse(r.value) : null; }
    catch { return null; }
  },
  async set(key, val) {
    try { await window.storage.set(key, JSON.stringify(val), true); return true; }
    catch { return false; }
  },
};

const SEED_PRODUCTS = [
  { id: 1, name: "NPK Fertilizer 20-20-20", category: "fertilizers", price: 4500, stock: 120, unit: "50kg bag", image: "🌱", description: "Balanced fertilizer for all crops. Boosts growth and yield." },
  { id: 2, name: "Urea Fertilizer", category: "fertilizers", price: 3200, stock: 85, unit: "50kg bag", image: "🌿", description: "High nitrogen content for leafy crops and cereals." },
  { id: 3, name: "DAP Fertilizer", category: "fertilizers", price: 5000, stock: 60, unit: "50kg bag", image: "🌾", description: "Diammonium phosphate for root development." },
  { id: 4, name: "Organic Compost", category: "fertilizers", price: 1800, stock: 200, unit: "25kg bag", image: "♻️", description: "100% organic compost to enrich soil naturally." },
  { id: 5, name: "BioShield Pesticide", category: "pesticides", price: 2500, stock: 45, unit: "1L bottle", image: "🛡️", description: "Broad-spectrum bio pesticide safe for vegetables." },
  { id: 6, name: "WeedKill Pro Herbicide", category: "pesticides", price: 3800, stock: 30, unit: "5L jerry", image: "🌿", description: "Selective herbicide for maize and sorghum fields." },
  { id: 7, name: "Maize Seeds (Hybrid)", category: "seeds", price: 7500, stock: 150, unit: "5kg pack", image: "🌽", description: "High-yield hybrid maize seeds, drought-tolerant." },
  { id: 8, name: "Tomato Seeds F1", category: "seeds", price: 4200, stock: 90, unit: "100g pack", image: "🍅", description: "F1 hybrid tomato seeds with disease resistance." },
  { id: 9, name: "Dairy Cow Feed Mix", category: "animal", price: 6000, stock: 75, unit: "50kg bag", image: "🐄", description: "Nutritional dairy cow feed to boost milk production." },
  { id: 10, name: "Poultry Layer Feed", category: "animal", price: 4800, stock: 110, unit: "50kg bag", image: "🐔", description: "Complete layer feed enriched with calcium." },
  { id: 11, name: "Goat Mineral Lick", category: "animal", price: 1500, stock: 200, unit: "2kg block", image: "🐐", description: "Mineral supplement block for goats and sheep." },
  { id: 12, name: "Drip Irrigation Kit", category: "equipment", price: 28000, stock: 15, unit: "per set (0.5ac)", image: "💧", description: "Complete drip irrigation kit for 0.5 acre." },
  { id: 13, name: "Hand Sprayer 16L", category: "equipment", price: 8500, stock: 40, unit: "per piece", image: "🪣", description: "Heavy-duty knapsack sprayer with adjustable nozzle." },
  { id: 14, name: "Soil pH Test Kit", category: "equipment", price: 3500, stock: 55, unit: "per kit", image: "🧪", description: "Test your soil pH easily. 100 tests per kit." },
];

const SEED_ADMIN = { id: "admin_001", name: "Admin", email: "admin@agristore.rw", password: "admin123", role: "admin", joinedAt: new Date().toISOString(), phone: "" };

const CATEGORIES = [
  { id: "all", label: "All Products", icon: "🌍" },
  { id: "fertilizers", label: "Fertilizers", icon: "🌱" },
  { id: "pesticides", label: "Pesticides", icon: "🛡️" },
  { id: "seeds", label: "Seeds", icon: "🌾" },
  { id: "animal", label: "Animal Care", icon: "🐄" },
  { id: "equipment", label: "Equipment", icon: "🔧" },
];

// ─── MAIN APP ────────────────────────────────────────────────────────────────
export default function AgriStore() {
  const [ready, setReady] = useState(false);
  const [page, setPage] = useState("home");
  const [products, setProducts] = useState([]);
  const [users, setUsers] = useState([]);
  const [orders, setOrders] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [cart, setCart] = useState([]);
  const [category, setCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState(null);
  const [adminTab, setAdminTab] = useState("dashboard");
  const [signupForm, setSignupForm] = useState({ name: "", email: "", password: "", confirm: "", phone: "" });
  const [loginForm, setLoginForm] = useState({ email: "", password: "" });
  const [newProduct, setNewProduct] = useState({ name: "", category: "fertilizers", price: "", stock: "", unit: "", image: "🌱", description: "" });
  const [editingProduct, setEditingProduct] = useState(null);
  const [dbStatus, setDbStatus] = useState("idle"); // idle | saving

  // ── INIT: load from DB ──
  useEffect(() => {
    (async () => {
      const [dbProducts, dbUsers, dbOrders, dbSession] = await Promise.all([
        DB.get("agri:products"),
        DB.get("agri:users"),
        DB.get("agri:orders"),
        DB.get("agri:session"),
      ]);
      const finalProducts = dbProducts || SEED_PRODUCTS;
      const finalUsers = dbUsers || [SEED_ADMIN];
      const finalOrders = dbOrders || [];
      if (!dbProducts) await DB.set("agri:products", finalProducts);
      if (!dbUsers) await DB.set("agri:users", finalUsers);
      if (!dbOrders) await DB.set("agri:orders", finalOrders);
      setProducts(finalProducts);
      setUsers(finalUsers);
      setOrders(finalOrders);
      if (dbSession) {
        const u = finalUsers.find(u => u.id === dbSession.id);
        if (u) setCurrentUser(u);
      }
      setReady(true);
    })();
  }, []);

  // ── PERSIST helpers ──
  const saveProducts = async (p) => { setProducts(p); setDbStatus("saving"); await DB.set("agri:products", p); setDbStatus("idle"); };
  const saveUsers = async (u) => { setUsers(u); await DB.set("agri:users", u); };
  const saveOrders = async (o) => { setOrders(o); await DB.set("agri:orders", o); };
  const saveSession = async (u) => { if (u) await DB.set("agri:session", { id: u.id }); else await DB.set("agri:session", null); };

  const showToast = (msg, type = "success") => { setToast({ msg, type }); setTimeout(() => setToast(null), 3200); };

  // ── AUTH ──
  const handleSignup = async () => {
    if (!signupForm.name || !signupForm.email || !signupForm.password) return showToast("Please fill all required fields", "error");
    if (signupForm.password !== signupForm.confirm) return showToast("Passwords don't match", "error");
    if (signupForm.password.length < 6) return showToast("Password must be at least 6 characters", "error");
    if (users.find(u => u.email.toLowerCase() === signupForm.email.toLowerCase())) return showToast("Email already registered", "error");
    const user = { id: `usr_${Date.now()}`, name: signupForm.name, email: signupForm.email, password: signupForm.password, phone: signupForm.phone, role: "user", joinedAt: new Date().toISOString() };
    const updated = [...users, user];
    await saveUsers(updated);
    setCurrentUser(user);
    await saveSession(user);
    setSignupForm({ name: "", email: "", password: "", confirm: "", phone: "" });
    showToast(`Welcome, ${user.name}! Your account is ready 🌿`);
    setPage("shop");
  };

  const handleLogin = async () => {
    if (!loginForm.email || !loginForm.password) return showToast("Enter your email and password", "error");
    const user = users.find(u => u.email.toLowerCase() === loginForm.email.toLowerCase() && u.password === loginForm.password);
    if (!user) return showToast("Incorrect email or password", "error");
    setCurrentUser(user);
    await saveSession(user);
    setLoginForm({ email: "", password: "" });
    showToast(`Welcome back, ${user.name}! 🌿`);
    setPage(user.role === "admin" ? "admin" : "shop");
  };

  const handleLogout = async () => { setCurrentUser(null); await saveSession(null); setCart([]); setPage("home"); showToast("Logged out successfully"); };

  // ── CART ──
  const addToCart = (product) => {
    setCart(prev => {
      const ex = prev.find(i => i.id === product.id);
      if (ex) return prev.map(i => i.id === product.id ? { ...i, qty: i.qty + 1 } : i);
      return [...prev, { ...product, qty: 1 }];
    });
    showToast(`${product.name} added to cart!`);
  };
  const removeFromCart = (id) => setCart(p => p.filter(i => i.id !== id));
  const updateQty = (id, qty) => { if (qty < 1) return removeFromCart(id); setCart(p => p.map(i => i.id === id ? { ...i, qty } : i)); };
  const cartTotal = cart.reduce((s, i) => s + i.price * i.qty, 0);
  const cartCount = cart.reduce((s, i) => s + i.qty, 0);

  const handleCheckout = async () => {
    if (!currentUser) { showToast("Please login to checkout", "error"); setPage("login"); return; }
    if (cart.length === 0) return showToast("Your cart is empty", "error");
    const order = { id: `ord_${Date.now()}`, userId: currentUser.id, userName: currentUser.name, userEmail: currentUser.email, items: cart, total: cartTotal, date: new Date().toLocaleDateString("en-RW"), createdAt: new Date().toISOString(), status: "Pending" };
    const updatedOrders = [...orders, order];
    const updatedProducts = products.map(p => { const ci = cart.find(c => c.id === p.id); return ci ? { ...p, stock: Math.max(0, p.stock - ci.qty) } : p; });
    await saveOrders(updatedOrders);
    await saveProducts(updatedProducts);
    setCart([]);
    showToast("Order placed successfully! 🎉");
    setPage("account");
  };

  // ── ADMIN: PRODUCTS ──
  const handleAddProduct = async () => {
    if (!newProduct.name || !newProduct.price || !newProduct.stock) return showToast("Fill all required fields", "error");
    const p = { ...newProduct, id: Date.now(), price: Number(newProduct.price), stock: Number(newProduct.stock), createdAt: new Date().toISOString() };
    await saveProducts([...products, p]);
    setNewProduct({ name: "", category: "fertilizers", price: "", stock: "", unit: "", image: "🌱", description: "" });
    showToast("Product added and saved to database!");
  };

  const handleDeleteProduct = async (id) => { await saveProducts(products.filter(p => p.id !== id)); showToast("Product removed from database"); };

  const handleUpdateProduct = async () => {
    await saveProducts(products.map(p => p.id === editingProduct.id ? { ...editingProduct, price: Number(editingProduct.price), stock: Number(editingProduct.stock) } : p));
    setEditingProduct(null);
    showToast("Product updated in database!");
  };

  const handleDeleteUser = async (id) => {
    if (id === currentUser.id) return showToast("Cannot delete yourself", "error");
    await saveUsers(users.filter(u => u.id !== id));
    showToast("User removed from database");
  };

  const handleUpdateOrderStatus = async (orderId, status) => {
    const updated = orders.map(o => o.id === orderId ? { ...o, status } : o);
    await saveOrders(updated);
    showToast(`Order marked as ${status}`);
  };

  // ── COMPUTED ──
  const filteredProducts = products.filter(p => (category === "all" || p.category === category) && p.name.toLowerCase().includes(search.toLowerCase()));
  const lowStockItems = products.filter(p => p.stock < 20);
  const totalInventoryValue = products.reduce((s, p) => s + p.price * p.stock, 0);
  const myOrders = orders.filter(o => o.userId === currentUser?.id);

  if (!ready) return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "#f0fdf4", gap: 16 }}>
      <div style={{ fontSize: 48 }}>🌿</div>
      <div style={{ fontSize: 20, fontWeight: 700, color: "#14532d" }}>Loading AgriStore...</div>
      <div style={{ fontSize: 14, color: "#666" }}>Connecting to database</div>
      <div style={{ width: 200, height: 4, background: "#dcfce7", borderRadius: 4, overflow: "hidden" }}>
        <div style={{ width: "60%", height: "100%", background: "#16a34a", borderRadius: 4, animation: "pulse 1.2s ease infinite" }} />
      </div>
    </div>
  );

  return (
    <div style={{ fontFamily: "'Georgia', 'Times New Roman', serif", background: "#f8fdf8", minHeight: "100vh", color: "#1a2e1a" }}>
      {/* TOAST */}
      {toast && (
        <div style={{ position: "fixed", top: 20, right: 20, zIndex: 9999, background: toast.type === "error" ? "#dc2626" : "#15803d", color: "#fff", padding: "13px 22px", borderRadius: 12, fontWeight: 600, fontSize: 14, boxShadow: "0 6px 24px rgba(0,0,0,0.2)", animation: "slideIn 0.3s ease", maxWidth: 340, display: "flex", alignItems: "center", gap: 10 }}>
          <span>{toast.type === "error" ? "⚠️" : "✅"}</span> {toast.msg}
        </div>
      )}

      {/* DB SAVING INDICATOR */}
      {dbStatus === "saving" && (
        <div style={{ position: "fixed", bottom: 16, right: 16, zIndex: 9998, background: "#166534", color: "#fff", padding: "7px 14px", borderRadius: 20, fontSize: 12, fontWeight: 600, opacity: 0.9 }}>
          💾 Saving to database…
        </div>
      )}

      {/* NAVBAR */}
      <nav style={{ background: "linear-gradient(90deg, #14532d 0%, #166534 100%)", color: "#fff", padding: "0 28px", display: "flex", alignItems: "center", justifyContent: "space-between", height: 66, boxShadow: "0 3px 16px rgba(0,0,0,0.18)", position: "sticky", top: 0, zIndex: 100 }}>
        <div onClick={() => setPage("home")} style={{ cursor: "pointer", display: "flex", alignItems: "center", gap: 12 }}>
          <span style={{ fontSize: 30 }}>🌿</span>
          <div>
            <div style={{ fontWeight: 800, fontSize: 18, letterSpacing: 0.3, fontFamily: "'Georgia', serif" }}>AgriStore Rwanda</div>
            <div style={{ fontSize: 10, opacity: 0.75, marginTop: -2, fontFamily: "sans-serif", letterSpacing: 0.5 }}>YOUR FARM, OUR MISSION</div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
          {[["home", "🏠 Home"], ["shop", "🛒 Shop"]].map(([p, label]) => (
            <button key={p} onClick={() => setPage(p)} style={{ background: page === p ? "rgba(255,255,255,0.15)" : "transparent", border: "none", color: "#fff", padding: "8px 14px", borderRadius: 8, cursor: "pointer", fontWeight: 600, fontSize: 13, fontFamily: "sans-serif" }}>{label}</button>
          ))}
          <button onClick={() => setPage("cart")} style={{ background: "transparent", border: "none", color: "#fff", padding: "8px 14px", borderRadius: 8, cursor: "pointer", fontWeight: 600, fontSize: 13, fontFamily: "sans-serif", position: "relative" }}>
            🛒 Cart {cartCount > 0 && <span style={{ background: "#f59e0b", color: "#1a2e1a", borderRadius: "50%", padding: "1px 6px", fontSize: 11, fontWeight: 800, marginLeft: 4 }}>{cartCount}</span>}
          </button>
          {currentUser ? (
            <>
              {currentUser.role === "admin" && <button onClick={() => setPage("admin")} style={{ background: "#f59e0b", border: "none", color: "#1a2e1a", padding: "8px 14px", borderRadius: 8, cursor: "pointer", fontWeight: 800, fontSize: 13, fontFamily: "sans-serif" }}>⚙️ Admin</button>}
              <button onClick={() => setPage("account")} style={{ background: "rgba(74,222,128,0.15)", border: "1px solid rgba(74,222,128,0.4)", color: "#4ade80", padding: "8px 16px", borderRadius: 8, cursor: "pointer", fontWeight: 700, fontSize: 13, fontFamily: "sans-serif" }}>👤 {currentUser.name.split(" ")[0]}</button>
              <button onClick={handleLogout} style={{ background: "transparent", border: "none", color: "#fca5a5", padding: "8px 10px", cursor: "pointer", fontWeight: 600, fontSize: 13, fontFamily: "sans-serif" }}>Logout</button>
            </>
          ) : (
            <>
              <button onClick={() => setPage("login")} style={{ background: "transparent", border: "1px solid rgba(255,255,255,0.35)", color: "#fff", padding: "8px 16px", borderRadius: 8, cursor: "pointer", fontWeight: 600, fontSize: 13, fontFamily: "sans-serif" }}>Login</button>
              <button onClick={() => setPage("signup")} style={{ background: "#4ade80", border: "none", color: "#14532d", padding: "8px 16px", borderRadius: 8, cursor: "pointer", fontWeight: 800, fontSize: 13, fontFamily: "sans-serif" }}>Sign Up Free</button>
            </>
          )}
        </div>
      </nav>

      {/* ═══════════════════ HOME ═══════════════════ */}
      {page === "home" && (
        <div>
          <div style={{ background: "linear-gradient(135deg, #052e16 0%, #14532d 50%, #166534 100%)", color: "#fff", padding: "90px 40px", textAlign: "center", position: "relative", overflow: "hidden" }}>
            <div style={{ position: "absolute", inset: 0, backgroundImage: "radial-gradient(ellipse at 15% 60%, rgba(74,222,128,0.12) 0%, transparent 55%), radial-gradient(ellipse at 85% 20%, rgba(245,158,11,0.1) 0%, transparent 55%)" }} />
            <div style={{ position: "relative", maxWidth: 720, margin: "0 auto" }}>
              <div style={{ display: "flex", justifyContent: "center", gap: 6, marginBottom: 20 }}>
                {["🌱", "🌾", "🐄", "🌽", "🐔", "💧"].map((e, i) => <span key={i} style={{ fontSize: 32, opacity: 0.85 }}>{e}</span>)}
              </div>
              <h1 style={{ fontSize: 46, fontWeight: 900, margin: "0 0 18px", lineHeight: 1.15, fontFamily: "'Georgia', serif" }}>
                Everything Your Farm<br /><span style={{ color: "#4ade80" }}>Needs to Thrive</span>
              </h1>
              <p style={{ fontSize: 18, opacity: 0.85, marginBottom: 36, lineHeight: 1.7, fontFamily: "sans-serif", maxWidth: 580, margin: "0 auto 36px" }}>Premium fertilizers, seeds, pesticides, animal feed and equipment — built for Rwandan farmers and livestock keepers.</p>
              <div style={{ display: "flex", gap: 12, justifyContent: "center" }}>
                <button onClick={() => setPage("shop")} style={{ background: "#4ade80", color: "#052e16", border: "none", padding: "15px 36px", borderRadius: 14, fontWeight: 800, fontSize: 17, cursor: "pointer", fontFamily: "sans-serif" }}>Shop Now →</button>
                <button onClick={() => setPage("signup")} style={{ background: "transparent", color: "#fff", border: "2px solid rgba(255,255,255,0.35)", padding: "15px 36px", borderRadius: 14, fontWeight: 700, fontSize: 17, cursor: "pointer", fontFamily: "sans-serif" }}>Create Free Account</button>
              </div>
            </div>
          </div>

          <div style={{ maxWidth: 1140, margin: "56px auto", padding: "0 24px" }}>
            <h2 style={{ textAlign: "center", fontSize: 30, fontWeight: 800, color: "#14532d", marginBottom: 10 }}>Shop by Category</h2>
            <p style={{ textAlign: "center", color: "#666", marginBottom: 32, fontFamily: "sans-serif" }}>Covering everything from crop inputs to livestock nutrition</p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 16 }}>
              {CATEGORIES.filter(c => c.id !== "all").map(cat => {
                const count = products.filter(p => p.category === cat.id).length;
                return (
                  <div key={cat.id} onClick={() => { setCategory(cat.id); setPage("shop"); }} style={{ background: "#fff", borderRadius: 18, padding: "26px 16px", textAlign: "center", cursor: "pointer", border: "2px solid #dcfce7", boxShadow: "0 2px 10px rgba(0,0,0,0.05)", transition: "all 0.2s" }}
                    onMouseEnter={e => { e.currentTarget.style.border = "2px solid #16a34a"; e.currentTarget.style.transform = "translateY(-5px)"; e.currentTarget.style.boxShadow = "0 10px 28px rgba(22,101,52,0.12)"; }}
                    onMouseLeave={e => { e.currentTarget.style.border = "2px solid #dcfce7"; e.currentTarget.style.transform = "none"; e.currentTarget.style.boxShadow = "0 2px 10px rgba(0,0,0,0.05)"; }}>
                    <div style={{ fontSize: 38, marginBottom: 10 }}>{cat.icon}</div>
                    <div style={{ fontWeight: 700, color: "#14532d", marginBottom: 4, fontFamily: "sans-serif" }}>{cat.label}</div>
                    <div style={{ fontSize: 13, color: "#888", fontFamily: "sans-serif" }}>{count} products</div>
                  </div>
                );
              })}
            </div>
          </div>

          <div style={{ background: "#fff", padding: "52px 24px" }}>
            <div style={{ maxWidth: 1140, margin: "0 auto" }}>
              <h2 style={{ fontSize: 28, fontWeight: 800, color: "#14532d", marginBottom: 30 }}>⭐ Featured Products</h2>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(230px, 1fr))", gap: 20 }}>
                {products.slice(0, 4).map(p => <ProductCard key={p.id} product={p} onAdd={() => addToCart(p)} />)}
              </div>
              <div style={{ textAlign: "center", marginTop: 28 }}>
                <button onClick={() => setPage("shop")} style={{ background: "#14532d", color: "#fff", border: "none", padding: "12px 32px", borderRadius: 12, fontWeight: 700, fontSize: 15, cursor: "pointer", fontFamily: "sans-serif" }}>View All Products →</button>
              </div>
            </div>
          </div>

          <div style={{ background: "#f0fdf4", padding: "48px 24px" }}>
            <div style={{ maxWidth: 1140, margin: "0 auto", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 24 }}>
              {[["🚚", "Fast Delivery", "Across all Rwanda provinces"], ["✅", "Certified Quality", "All products are verified"], ["💳", "Easy Payments", "MoMo, cash & bank transfer"], ["📞", "Agronomy Support", "Expert advice available"]].map(([icon, title, desc]) => (
                <div key={title} style={{ textAlign: "center", padding: 28 }}>
                  <div style={{ fontSize: 38, marginBottom: 10 }}>{icon}</div>
                  <div style={{ fontWeight: 700, color: "#14532d", fontSize: 16, marginBottom: 6, fontFamily: "sans-serif" }}>{title}</div>
                  <div style={{ color: "#666", fontSize: 14, fontFamily: "sans-serif" }}>{desc}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ═══════════════════ SHOP ═══════════════════ */}
      {page === "shop" && (
        <div style={{ maxWidth: 1200, margin: "0 auto", padding: "32px 24px" }}>
          <div style={{ display: "flex", gap: 10, marginBottom: 20, flexWrap: "wrap", alignItems: "center" }}>
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="🔍 Search products..." style={{ flex: 1, minWidth: 200, padding: "11px 16px", border: "2px solid #dcfce7", borderRadius: 10, fontSize: 15, outline: "none", background: "#fff", fontFamily: "sans-serif" }} />
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {CATEGORIES.map(cat => (
                <button key={cat.id} onClick={() => setCategory(cat.id)} style={{ background: category === cat.id ? "#14532d" : "#fff", color: category === cat.id ? "#fff" : "#14532d", border: "2px solid #dcfce7", padding: "8px 14px", borderRadius: 8, cursor: "pointer", fontWeight: 600, fontSize: 13, fontFamily: "sans-serif" }}>
                  {cat.icon} {cat.label}
                </button>
              ))}
            </div>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
            <p style={{ color: "#666", margin: 0, fontFamily: "sans-serif" }}>{filteredProducts.length} products found</p>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(230px, 1fr))", gap: 20 }}>
            {filteredProducts.map(p => <ProductCard key={p.id} product={p} onAdd={() => addToCart(p)} />)}
            {filteredProducts.length === 0 && <div style={{ gridColumn: "1/-1", textAlign: "center", padding: 60, color: "#999", fontFamily: "sans-serif" }}>No products found 😔</div>}
          </div>
        </div>
      )}

      {/* ═══════════════════ CART ═══════════════════ */}
      {page === "cart" && (
        <div style={{ maxWidth: 820, margin: "44px auto", padding: "0 24px" }}>
          <h2 style={{ fontSize: 28, fontWeight: 800, color: "#14532d", marginBottom: 24 }}>🛒 Your Cart</h2>
          {cart.length === 0 ? (
            <div style={{ textAlign: "center", padding: 64, background: "#fff", borderRadius: 20, border: "2px solid #dcfce7" }}>
              <div style={{ fontSize: 52, marginBottom: 14 }}>🛒</div>
              <p style={{ color: "#666", fontFamily: "sans-serif", marginBottom: 20 }}>Your cart is empty</p>
              <button onClick={() => setPage("shop")} style={{ background: "#16a34a", color: "#fff", border: "none", padding: "12px 28px", borderRadius: 10, fontWeight: 700, cursor: "pointer", fontFamily: "sans-serif" }}>Start Shopping</button>
            </div>
          ) : (
            <>
              <div style={{ background: "#fff", borderRadius: 18, border: "2px solid #dcfce7", overflow: "hidden", marginBottom: 20 }}>
                {cart.map(item => (
                  <div key={item.id} style={{ display: "flex", alignItems: "center", gap: 16, padding: "16px 20px", borderBottom: "1px solid #f0fdf4" }}>
                    <span style={{ fontSize: 34 }}>{item.image}</span>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 700, color: "#14532d" }}>{item.name}</div>
                      <div style={{ fontSize: 13, color: "#888", fontFamily: "sans-serif" }}>{item.unit}</div>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <button onClick={() => updateQty(item.id, item.qty - 1)} style={{ background: "#f0fdf4", border: "1px solid #dcfce7", width: 30, height: 30, borderRadius: 6, cursor: "pointer", fontWeight: 800, fontSize: 16 }}>-</button>
                      <span style={{ fontWeight: 700, minWidth: 28, textAlign: "center", fontFamily: "sans-serif" }}>{item.qty}</span>
                      <button onClick={() => updateQty(item.id, item.qty + 1)} style={{ background: "#f0fdf4", border: "1px solid #dcfce7", width: 30, height: 30, borderRadius: 6, cursor: "pointer", fontWeight: 800, fontSize: 16 }}>+</button>
                    </div>
                    <div style={{ fontWeight: 800, color: "#14532d", minWidth: 100, textAlign: "right", fontFamily: "sans-serif" }}>RWF {(item.price * item.qty).toLocaleString()}</div>
                    <button onClick={() => removeFromCart(item.id)} style={{ background: "#fee2e2", border: "none", color: "#dc2626", width: 30, height: 30, borderRadius: 6, cursor: "pointer", fontWeight: 700 }}>×</button>
                  </div>
                ))}
              </div>
              <div style={{ background: "#fff", borderRadius: 18, border: "2px solid #dcfce7", padding: 24, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <div style={{ fontSize: 14, color: "#666", fontFamily: "sans-serif" }}>Total Amount ({cartCount} items)</div>
                  <div style={{ fontSize: 30, fontWeight: 900, color: "#14532d" }}>RWF {cartTotal.toLocaleString()}</div>
                </div>
                <button onClick={handleCheckout} style={{ background: "#16a34a", color: "#fff", border: "none", padding: "15px 36px", borderRadius: 14, fontWeight: 800, fontSize: 16, cursor: "pointer", fontFamily: "sans-serif" }}>Place Order →</button>
              </div>
            </>
          )}
        </div>
      )}

      {/* ═══════════════════ SIGNUP ═══════════════════ */}
      {page === "signup" && (
        <div style={{ maxWidth: 460, margin: "56px auto", padding: "0 24px" }}>
          <div style={{ background: "#fff", borderRadius: 22, border: "2px solid #dcfce7", padding: 40, boxShadow: "0 6px 32px rgba(0,0,0,0.07)" }}>
            <div style={{ textAlign: "center", marginBottom: 30 }}>
              <div style={{ fontSize: 42, marginBottom: 8 }}>🌿</div>
              <h2 style={{ fontSize: 26, fontWeight: 800, color: "#14532d", margin: 0 }}>Create Your Account</h2>
              <p style={{ color: "#666", marginTop: 8, fontSize: 14, fontFamily: "sans-serif" }}>Join thousands of Rwandan farmers & livestock keepers</p>
            </div>
            {[["Full Name *", "name", "text", "e.g. Jean Bosco"], ["Email Address *", "email", "email", "e.g. jean@gmail.com"], ["Phone Number", "phone", "tel", "e.g. 0788 000 000"], ["Password *", "password", "password", "Min. 6 characters"], ["Confirm Password *", "confirm", "password", "Repeat your password"]].map(([label, field, type, ph]) => (
              <div key={field} style={{ marginBottom: 16 }}>
                <label style={{ fontSize: 13, fontWeight: 700, color: "#14532d", display: "block", marginBottom: 6, fontFamily: "sans-serif" }}>{label}</label>
                <input type={type} placeholder={ph} value={signupForm[field]} onChange={e => setSignupForm(p => ({ ...p, [field]: e.target.value }))}
                  style={{ width: "100%", padding: "11px 14px", border: "2px solid #dcfce7", borderRadius: 10, fontSize: 14, outline: "none", boxSizing: "border-box", fontFamily: "sans-serif" }}
                  onFocus={e => e.target.style.borderColor = "#16a34a"} onBlur={e => e.target.style.borderColor = "#dcfce7"} />
              </div>
            ))}
            <button onClick={handleSignup} style={{ width: "100%", background: "linear-gradient(135deg, #16a34a, #15803d)", color: "#fff", border: "none", padding: "14px", borderRadius: 12, fontWeight: 800, fontSize: 15, cursor: "pointer", marginTop: 6, fontFamily: "sans-serif" }}>
              Create Account & Start Shopping →
            </button>
            <p style={{ textAlign: "center", color: "#666", marginTop: 18, fontSize: 14, fontFamily: "sans-serif" }}>
              Already have an account? <span onClick={() => setPage("login")} style={{ color: "#16a34a", cursor: "pointer", fontWeight: 700 }}>Login here</span>
            </p>
          </div>
        </div>
      )}

      {/* ═══════════════════ LOGIN ═══════════════════ */}
      {page === "login" && (
        <div style={{ maxWidth: 460, margin: "56px auto", padding: "0 24px" }}>
          <div style={{ background: "#fff", borderRadius: 22, border: "2px solid #dcfce7", padding: 40, boxShadow: "0 6px 32px rgba(0,0,0,0.07)" }}>
            <div style={{ textAlign: "center", marginBottom: 30 }}>
              <div style={{ fontSize: 42, marginBottom: 8 }}>🔐</div>
              <h2 style={{ fontSize: 26, fontWeight: 800, color: "#14532d", margin: 0 }}>Welcome Back</h2>
              <p style={{ color: "#666", marginTop: 8, fontSize: 14, fontFamily: "sans-serif" }}>Sign in to your AgriStore account</p>
            </div>
            {[["Email Address", "email", "email", "your@email.com"], ["Password", "password", "password", "Your password"]].map(([label, field, type, ph]) => (
              <div key={field} style={{ marginBottom: 18 }}>
                <label style={{ fontSize: 13, fontWeight: 700, color: "#14532d", display: "block", marginBottom: 6, fontFamily: "sans-serif" }}>{label}</label>
                <input type={type} placeholder={ph} value={loginForm[field]} onChange={e => setLoginForm(p => ({ ...p, [field]: e.target.value }))}
                  onKeyDown={e => e.key === "Enter" && handleLogin()}
                  style={{ width: "100%", padding: "11px 14px", border: "2px solid #dcfce7", borderRadius: 10, fontSize: 14, outline: "none", boxSizing: "border-box", fontFamily: "sans-serif" }}
                  onFocus={e => e.target.style.borderColor = "#16a34a"} onBlur={e => e.target.style.borderColor = "#dcfce7"} />
              </div>
            ))}
            <div style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: 10, padding: "11px 14px", marginBottom: 18, fontSize: 13, color: "#166534", fontFamily: "sans-serif" }}>
              💡 Admin credentials: <strong>admin@agristore.rw</strong> / <strong>admin123</strong>
            </div>
            <button onClick={handleLogin} style={{ width: "100%", background: "linear-gradient(135deg, #16a34a, #15803d)", color: "#fff", border: "none", padding: "14px", borderRadius: 12, fontWeight: 800, fontSize: 15, cursor: "pointer", fontFamily: "sans-serif" }}>Login to My Account →</button>
            <p style={{ textAlign: "center", color: "#666", marginTop: 18, fontSize: 14, fontFamily: "sans-serif" }}>
              No account yet? <span onClick={() => setPage("signup")} style={{ color: "#16a34a", cursor: "pointer", fontWeight: 700 }}>Sign up free</span>
            </p>
          </div>
        </div>
      )}

      {/* ═══════════════════ ACCOUNT ═══════════════════ */}
      {page === "account" && currentUser && (
        <div style={{ maxWidth: 860, margin: "40px auto", padding: "0 24px" }}>
          <div style={{ background: "linear-gradient(135deg, #14532d, #166534)", borderRadius: 22, padding: "36px", color: "#fff", marginBottom: 28, display: "flex", gap: 20, alignItems: "center" }}>
            <div style={{ width: 72, height: 72, background: "rgba(255,255,255,0.15)", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 32, flexShrink: 0 }}>{currentUser.name[0].toUpperCase()}</div>
            <div style={{ flex: 1 }}>
              <h2 style={{ margin: "0 0 6px", fontSize: 24, fontWeight: 800 }}>{currentUser.name}</h2>
              <div style={{ opacity: 0.85, fontFamily: "sans-serif", fontSize: 14 }}>📧 {currentUser.email}</div>
              {currentUser.phone && <div style={{ opacity: 0.75, fontFamily: "sans-serif", fontSize: 13, marginTop: 3 }}>📞 {currentUser.phone}</div>}
              <div style={{ opacity: 0.65, fontFamily: "sans-serif", fontSize: 12, marginTop: 4 }}>Member since {new Date(currentUser.joinedAt).toLocaleDateString("en-RW", { year: "numeric", month: "long" })}</div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ background: "rgba(255,255,255,0.15)", borderRadius: 12, padding: "10px 18px", textAlign: "center" }}>
                <div style={{ fontSize: 28, fontWeight: 900 }}>{myOrders.length}</div>
                <div style={{ fontSize: 12, opacity: 0.8, fontFamily: "sans-serif" }}>Total Orders</div>
              </div>
            </div>
          </div>

          <h3 style={{ fontSize: 20, fontWeight: 800, color: "#14532d", marginBottom: 16 }}>📦 My Orders</h3>
          {myOrders.length === 0 ? (
            <div style={{ background: "#fff", borderRadius: 18, border: "2px solid #dcfce7", padding: "48px", textAlign: "center" }}>
              <div style={{ fontSize: 40, marginBottom: 12 }}>📦</div>
              <p style={{ color: "#999", fontFamily: "sans-serif", marginBottom: 16 }}>You haven't placed any orders yet</p>
              <button onClick={() => setPage("shop")} style={{ background: "#16a34a", color: "#fff", border: "none", padding: "11px 26px", borderRadius: 10, fontWeight: 700, cursor: "pointer", fontFamily: "sans-serif" }}>Start Shopping →</button>
            </div>
          ) : (
            myOrders.slice().reverse().map(order => (
              <div key={order.id} style={{ background: "#fff", borderRadius: 16, border: "2px solid #dcfce7", padding: "20px 24px", marginBottom: 14 }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10, flexWrap: "wrap", gap: 8 }}>
                  <span style={{ fontWeight: 700, color: "#14532d", fontFamily: "sans-serif" }}>Order #{order.id.slice(-6).toUpperCase()}</span>
                  <span style={{ background: order.status === "Delivered" ? "#dcfce7" : order.status === "Cancelled" ? "#fee2e2" : "#fef3c7", color: order.status === "Delivered" ? "#14532d" : order.status === "Cancelled" ? "#dc2626" : "#92400e", padding: "4px 12px", borderRadius: 20, fontSize: 12, fontWeight: 700, fontFamily: "sans-serif" }}>{order.status}</span>
                </div>
                <div style={{ fontSize: 13, color: "#888", marginBottom: 10, fontFamily: "sans-serif" }}>{order.date} · {order.items.length} item(s)</div>
                <div style={{ borderTop: "1px solid #f0fdf4", paddingTop: 10, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div style={{ fontSize: 13, color: "#555", fontFamily: "sans-serif" }}>{order.items.map(i => `${i.image}${i.name}`).join(", ")}</div>
                  <div style={{ fontWeight: 900, color: "#14532d", fontSize: 18 }}>RWF {order.total.toLocaleString()}</div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* ═══════════════════ ADMIN ═══════════════════ */}
      {page === "admin" && currentUser?.role === "admin" && (
        <div style={{ maxWidth: 1240, margin: "0 auto", padding: "32px 24px" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 28 }}>
            <div>
              <h1 style={{ margin: 0, fontSize: 26, fontWeight: 900, color: "#14532d" }}>⚙️ Admin Dashboard</h1>
              <p style={{ margin: "4px 0 0", color: "#666", fontFamily: "sans-serif", fontSize: 14 }}>All data stored in persistent database</p>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              {[["dashboard", "📊 Overview"], ["products", "📦 Products"], ["addProduct", "➕ Add Product"], ["orders", "🧾 Orders"], ["users", "👥 Users"]].map(([tab, label]) => (
                <button key={tab} onClick={() => setAdminTab(tab)} style={{ background: adminTab === tab ? "#14532d" : "#fff", color: adminTab === tab ? "#fff" : "#14532d", border: "2px solid #dcfce7", padding: "9px 16px", borderRadius: 10, cursor: "pointer", fontWeight: 700, fontSize: 13, fontFamily: "sans-serif" }}>{label}</button>
              ))}
            </div>
          </div>

          {/* DASHBOARD OVERVIEW */}
          {adminTab === "dashboard" && (
            <div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 18, marginBottom: 32 }}>
                {[
                  ["📦", "Total Products", products.length, "#dcfce7", "#14532d"],
                  ["⚠️", "Low Stock (<20)", lowStockItems.length, lowStockItems.length > 0 ? "#fef3c7" : "#dcfce7", lowStockItems.length > 0 ? "#92400e" : "#14532d"],
                  ["👥", "Registered Users", users.filter(u => u.role !== "admin").length, "#dbeafe", "#1e40af"],
                  ["🧾", "Total Orders", orders.length, "#f3e8ff", "#6b21a8"],
                  ["💰", "Inventory Value", `RWF ${Math.round(totalInventoryValue / 1000)}K`, "#dcfce7", "#14532d"],
                  ["📈", "Revenue (Est.)", `RWF ${Math.round(orders.reduce((s, o) => s + o.total, 0) / 1000)}K`, "#fef3c7", "#92400e"],
                ].map(([icon, label, val, bg, color]) => (
                  <div key={label} style={{ background: bg, borderRadius: 16, padding: "22px 22px" }}>
                    <div style={{ fontSize: 30, marginBottom: 8 }}>{icon}</div>
                    <div style={{ fontSize: 28, fontWeight: 900, color, fontFamily: "sans-serif" }}>{val}</div>
                    <div style={{ fontSize: 13, color, opacity: 0.75, marginTop: 2, fontFamily: "sans-serif" }}>{label}</div>
                  </div>
                ))}
              </div>
              {lowStockItems.length > 0 && (
                <div style={{ background: "#fef3c7", border: "2px solid #fbbf24", borderRadius: 16, padding: "22px 24px", marginBottom: 24 }}>
                  <h3 style={{ color: "#92400e", margin: "0 0 14px", fontFamily: "sans-serif" }}>⚠️ Low Stock Alert — Restock Needed</h3>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 10 }}>
                    {lowStockItems.map(p => (
                      <div key={p.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: "#fff", padding: "10px 14px", borderRadius: 10 }}>
                        <span style={{ fontWeight: 600, color: "#92400e", fontFamily: "sans-serif", fontSize: 13 }}>{p.image} {p.name}</span>
                        <span style={{ background: p.stock === 0 ? "#dc2626" : "#f59e0b", color: "#fff", padding: "2px 10px", borderRadius: 20, fontSize: 12, fontWeight: 800, fontFamily: "sans-serif" }}>{p.stock === 0 ? "OUT" : `${p.stock} left`}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <div style={{ background: "#fff", borderRadius: 16, border: "2px solid #dcfce7", padding: 24 }}>
                <h3 style={{ color: "#14532d", margin: "0 0 16px", fontFamily: "sans-serif" }}>🧾 Recent Orders</h3>
                {orders.length === 0 ? <p style={{ color: "#999", fontFamily: "sans-serif" }}>No orders yet</p> : (
                  orders.slice(-5).reverse().map(o => (
                    <div key={o.id} style={{ display: "flex", justifyContent: "space-between", padding: "10px 0", borderBottom: "1px solid #f0fdf4", fontFamily: "sans-serif", fontSize: 14 }}>
                      <span><strong>#{o.id.slice(-6).toUpperCase()}</strong> — {o.userName}</span>
                      <span style={{ fontWeight: 700, color: "#14532d" }}>RWF {o.total.toLocaleString()}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* PRODUCTS TABLE */}
          {adminTab === "products" && (
            <div>
              <h2 style={{ fontSize: 22, fontWeight: 800, color: "#14532d", marginBottom: 20, fontFamily: "sans-serif" }}>📦 Products ({products.length})</h2>
              <div style={{ background: "#fff", borderRadius: 18, border: "2px solid #dcfce7", overflow: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontFamily: "sans-serif" }}>
                  <thead>
                    <tr style={{ background: "#14532d", color: "#fff" }}>
                      {["#", "Product", "Category", "Price (RWF)", "Stock", "Created", "Actions"].map(h => (
                        <th key={h} style={{ padding: "12px 16px", textAlign: "left", fontWeight: 700, fontSize: 13, whiteSpace: "nowrap" }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {products.map((p, i) => (
                      <tr key={p.id} style={{ borderBottom: "1px solid #f0fdf4" }}>
                        <td style={{ padding: "12px 16px", color: "#999", fontSize: 13 }}>{i + 1}</td>
                        <td style={{ padding: "12px 16px" }}>
                          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                            <span style={{ fontSize: 22 }}>{p.image}</span>
                            <div>
                              <div style={{ fontWeight: 700, color: "#14532d", fontSize: 14 }}>{p.name}</div>
                              <div style={{ fontSize: 12, color: "#888" }}>{p.unit}</div>
                            </div>
                          </div>
                        </td>
                        <td style={{ padding: "12px 16px", color: "#666", textTransform: "capitalize", fontSize: 13 }}>{p.category}</td>
                        <td style={{ padding: "12px 16px", fontWeight: 700, color: "#14532d" }}>{p.price.toLocaleString()}</td>
                        <td style={{ padding: "12px 16px" }}>
                          <span style={{ background: p.stock === 0 ? "#dc2626" : p.stock < 20 ? "#fef3c7" : "#dcfce7", color: p.stock === 0 ? "#fff" : p.stock < 20 ? "#92400e" : "#14532d", padding: "3px 10px", borderRadius: 20, fontWeight: 700, fontSize: 12 }}>
                            {p.stock === 0 ? "OUT" : p.stock}
                          </span>
                        </td>
                        <td style={{ padding: "12px 16px", fontSize: 12, color: "#999" }}>{p.createdAt ? new Date(p.createdAt).toLocaleDateString() : "—"}</td>
                        <td style={{ padding: "12px 16px" }}>
                          <div style={{ display: "flex", gap: 6 }}>
                            <button onClick={() => setEditingProduct({ ...p })} style={{ background: "#dbeafe", border: "none", color: "#1e40af", padding: "5px 12px", borderRadius: 6, cursor: "pointer", fontWeight: 700, fontSize: 12 }}>Edit</button>
                            <button onClick={() => handleDeleteProduct(p.id)} style={{ background: "#fee2e2", border: "none", color: "#dc2626", padding: "5px 12px", borderRadius: 6, cursor: "pointer", fontWeight: 700, fontSize: 12 }}>Delete</button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {/* EDIT MODAL */}
              {editingProduct && (
                <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 300, display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <div style={{ background: "#fff", borderRadius: 22, padding: 36, width: 460, maxWidth: "92vw", maxHeight: "90vh", overflowY: "auto" }}>
                    <h3 style={{ color: "#14532d", margin: "0 0 22px", fontFamily: "sans-serif" }}>✏️ Edit Product</h3>
                    {[["Product Name", "name", "text"], ["Price (RWF)", "price", "number"], ["Stock Quantity", "stock", "number"], ["Unit", "unit", "text"]].map(([label, field, type]) => (
                      <div key={field} style={{ marginBottom: 16 }}>
                        <label style={{ fontSize: 13, fontWeight: 700, color: "#14532d", display: "block", marginBottom: 5, fontFamily: "sans-serif" }}>{label}</label>
                        <input type={type} value={editingProduct[field]} onChange={e => setEditingProduct(p => ({ ...p, [field]: e.target.value }))}
                          style={{ width: "100%", padding: "10px 13px", border: "2px solid #dcfce7", borderRadius: 9, fontSize: 14, outline: "none", boxSizing: "border-box", fontFamily: "sans-serif" }} />
                      </div>
                    ))}
                    <div style={{ marginBottom: 16 }}>
                      <label style={{ fontSize: 13, fontWeight: 700, color: "#14532d", display: "block", marginBottom: 5, fontFamily: "sans-serif" }}>Description</label>
                      <textarea value={editingProduct.description} onChange={e => setEditingProduct(p => ({ ...p, description: e.target.value }))} rows={3}
                        style={{ width: "100%", padding: "10px 13px", border: "2px solid #dcfce7", borderRadius: 9, fontSize: 14, outline: "none", resize: "vertical", boxSizing: "border-box", fontFamily: "sans-serif" }} />
                    </div>
                    <div style={{ display: "flex", gap: 10 }}>
                      <button onClick={handleUpdateProduct} style={{ flex: 1, background: "#16a34a", color: "#fff", border: "none", padding: "12px", borderRadius: 10, fontWeight: 700, cursor: "pointer", fontFamily: "sans-serif" }}>💾 Save to Database</button>
                      <button onClick={() => setEditingProduct(null)} style={{ flex: 1, background: "#f3f4f6", color: "#666", border: "none", padding: "12px", borderRadius: 10, fontWeight: 700, cursor: "pointer", fontFamily: "sans-serif" }}>Cancel</button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ADD PRODUCT */}
          {adminTab === "addProduct" && (
            <div style={{ maxWidth: 580 }}>
              <h2 style={{ fontSize: 22, fontWeight: 800, color: "#14532d", marginBottom: 24, fontFamily: "sans-serif" }}>➕ Add New Product</h2>
              <div style={{ background: "#fff", borderRadius: 18, border: "2px solid #dcfce7", padding: 30 }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                  {[["Product Name *", "name", "text"], ["Price (RWF) *", "price", "number"], ["Stock Qty *", "stock", "number"], ["Unit (e.g. 50kg bag)", "unit", "text"]].map(([label, field, type]) => (
                    <div key={field}>
                      <label style={{ fontSize: 13, fontWeight: 700, color: "#14532d", display: "block", marginBottom: 5, fontFamily: "sans-serif" }}>{label}</label>
                      <input type={type} placeholder={label.replace(" *", "")} value={newProduct[field]} onChange={e => setNewProduct(p => ({ ...p, [field]: e.target.value }))}
                        style={{ width: "100%", padding: "10px 12px", border: "2px solid #dcfce7", borderRadius: 9, fontSize: 14, outline: "none", boxSizing: "border-box", fontFamily: "sans-serif" }} />
                    </div>
                  ))}
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginTop: 16 }}>
                  <div>
                    <label style={{ fontSize: 13, fontWeight: 700, color: "#14532d", display: "block", marginBottom: 5, fontFamily: "sans-serif" }}>Category</label>
                    <select value={newProduct.category} onChange={e => setNewProduct(p => ({ ...p, category: e.target.value }))}
                      style={{ width: "100%", padding: "10px 12px", border: "2px solid #dcfce7", borderRadius: 9, fontSize: 14, outline: "none", fontFamily: "sans-serif" }}>
                      {CATEGORIES.filter(c => c.id !== "all").map(c => <option key={c.id} value={c.id}>{c.icon} {c.label}</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize: 13, fontWeight: 700, color: "#14532d", display: "block", marginBottom: 5, fontFamily: "sans-serif" }}>Emoji Icon</label>
                    <input value={newProduct.image} onChange={e => setNewProduct(p => ({ ...p, image: e.target.value }))} placeholder="🌱"
                      style={{ width: "100%", padding: "10px 12px", border: "2px solid #dcfce7", borderRadius: 9, fontSize: 22, outline: "none", boxSizing: "border-box", textAlign: "center" }} />
                  </div>
                </div>
                <div style={{ marginTop: 16 }}>
                  <label style={{ fontSize: 13, fontWeight: 700, color: "#14532d", display: "block", marginBottom: 5, fontFamily: "sans-serif" }}>Description</label>
                  <textarea value={newProduct.description} onChange={e => setNewProduct(p => ({ ...p, description: e.target.value }))} rows={3} placeholder="Describe the product benefits and usage..."
                    style={{ width: "100%", padding: "10px 12px", border: "2px solid #dcfce7", borderRadius: 9, fontSize: 14, outline: "none", resize: "vertical", boxSizing: "border-box", fontFamily: "sans-serif" }} />
                </div>
                <button onClick={handleAddProduct} style={{ width: "100%", background: "linear-gradient(135deg, #16a34a, #15803d)", color: "#fff", border: "none", padding: "14px", borderRadius: 12, fontWeight: 800, fontSize: 15, cursor: "pointer", marginTop: 18, fontFamily: "sans-serif" }}>
                  💾 Add & Save to Database
                </button>
              </div>
            </div>
          )}

          {/* ORDERS */}
          {adminTab === "orders" && (
            <div>
              <h2 style={{ fontSize: 22, fontWeight: 800, color: "#14532d", marginBottom: 20, fontFamily: "sans-serif" }}>🧾 All Orders ({orders.length})</h2>
              {orders.length === 0 ? (
                <div style={{ background: "#fff", borderRadius: 16, border: "2px solid #dcfce7", padding: 48, textAlign: "center", color: "#999", fontFamily: "sans-serif" }}>No orders yet</div>
              ) : (
                orders.slice().reverse().map(order => (
                  <div key={order.id} style={{ background: "#fff", borderRadius: 16, border: "2px solid #dcfce7", padding: "20px 24px", marginBottom: 14 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8, flexWrap: "wrap", gap: 8 }}>
                      <div>
                        <span style={{ fontWeight: 800, color: "#14532d", fontFamily: "sans-serif" }}>#{order.id.slice(-6).toUpperCase()}</span>
                        <span style={{ marginLeft: 12, color: "#666", fontFamily: "sans-serif", fontSize: 14 }}>👤 {order.userName} · {order.userEmail}</span>
                      </div>
                      <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                        {["Pending", "Processing", "Delivered", "Cancelled"].map(s => (
                          <button key={s} onClick={() => handleUpdateOrderStatus(order.id, s)} style={{ background: order.status === s ? "#14532d" : "#f0fdf4", color: order.status === s ? "#fff" : "#14532d", border: "none", padding: "4px 10px", borderRadius: 6, cursor: "pointer", fontWeight: 600, fontSize: 11, fontFamily: "sans-serif" }}>{s}</button>
                        ))}
                      </div>
                    </div>
                    <div style={{ fontSize: 13, color: "#888", marginBottom: 8, fontFamily: "sans-serif" }}>{order.date} · {order.items.length} items</div>
                    <div style={{ fontSize: 13, color: "#555", fontFamily: "sans-serif", marginBottom: 8 }}>{order.items.map(i => `${i.image} ${i.name} ×${i.qty}`).join(" · ")}</div>
                    <div style={{ fontWeight: 900, color: "#14532d", fontSize: 18 }}>RWF {order.total.toLocaleString()}</div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* USERS */}
          {adminTab === "users" && (
            <div>
              <h2 style={{ fontSize: 22, fontWeight: 800, color: "#14532d", marginBottom: 20, fontFamily: "sans-serif" }}>👥 All Users ({users.length})</h2>
              <div style={{ background: "#fff", borderRadius: 18, border: "2px solid #dcfce7", overflow: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontFamily: "sans-serif" }}>
                  <thead>
                    <tr style={{ background: "#14532d", color: "#fff" }}>
                      {["Avatar", "Name", "Email", "Phone", "Role", "Joined", "Orders", "Actions"].map(h => (
                        <th key={h} style={{ padding: "12px 16px", textAlign: "left", fontWeight: 700, fontSize: 13, whiteSpace: "nowrap" }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {users.map(u => {
                      const userOrders = orders.filter(o => o.userId === u.id);
                      return (
                        <tr key={u.id} style={{ borderBottom: "1px solid #f0fdf4" }}>
                          <td style={{ padding: "12px 16px" }}>
                            <div style={{ width: 38, height: 38, background: u.role === "admin" ? "#fef3c7" : "#dcfce7", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, color: u.role === "admin" ? "#92400e" : "#14532d", fontSize: 16 }}>{u.name[0].toUpperCase()}</div>
                          </td>
                          <td style={{ padding: "12px 16px", fontWeight: 700, color: "#14532d", fontSize: 14 }}>{u.name}</td>
                          <td style={{ padding: "12px 16px", color: "#666", fontSize: 13 }}>{u.email}</td>
                          <td style={{ padding: "12px 16px", color: "#666", fontSize: 13 }}>{u.phone || "—"}</td>
                          <td style={{ padding: "12px 16px" }}>
                            <span style={{ background: u.role === "admin" ? "#fef3c7" : "#dcfce7", color: u.role === "admin" ? "#92400e" : "#14532d", padding: "3px 12px", borderRadius: 20, fontSize: 12, fontWeight: 800, textTransform: "uppercase" }}>{u.role}</span>
                          </td>
                          <td style={{ padding: "12px 16px", fontSize: 12, color: "#999" }}>{u.joinedAt ? new Date(u.joinedAt).toLocaleDateString() : "—"}</td>
                          <td style={{ padding: "12px 16px", fontWeight: 700, color: "#14532d" }}>{userOrders.length}</td>
                          <td style={{ padding: "12px 16px" }}>
                            {u.role !== "admin" && (
                              <button onClick={() => handleDeleteUser(u.id)} style={{ background: "#fee2e2", border: "none", color: "#dc2626", padding: "5px 12px", borderRadius: 6, cursor: "pointer", fontWeight: 700, fontSize: 12 }}>Remove</button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* FOOTER */}
      <footer style={{ background: "#052e16", color: "#fff", padding: "40px 24px", marginTop: 56, textAlign: "center" }}>
        <div style={{ fontSize: 30, marginBottom: 10 }}>🌿</div>
        <div style={{ fontWeight: 800, fontSize: 20, marginBottom: 6 }}>AgriStore Rwanda</div>
        <div style={{ opacity: 0.7, fontFamily: "sans-serif", fontSize: 14, marginBottom: 16 }}>Empowering farmers & livestock keepers across Rwanda</div>
        <div style={{ opacity: 0.55, fontFamily: "sans-serif", fontSize: 13 }}>📞 +250 788 000 000 · ✉️ info@agristore.rw · Kigali, Rwanda</div>
        <div style={{ marginTop: 20, opacity: 0.4, fontFamily: "sans-serif", fontSize: 12 }}>© 2025 AgriStore Rwanda · All data stored securely in persistent database</div>
      </footer>

      <style>{`
        @keyframes slideIn { from { transform: translateX(50px); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
        @keyframes pulse { 0%,100% { opacity: 1; } 50% { opacity: 0.4; } }
        * { box-sizing: border-box; }
      `}</style>
    </div>
  );
}

function ProductCard({ product, onAdd }) {
  const [hovered, setHovered] = useState(false);
  return (
    <div onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
      style={{ background: "#fff", borderRadius: 18, border: `2px solid ${hovered ? "#16a34a" : "#dcfce7"}`, overflow: "hidden", transition: "all 0.22s", transform: hovered ? "translateY(-5px)" : "none", boxShadow: hovered ? "0 12px 32px rgba(22,101,52,0.13)" : "0 2px 10px rgba(0,0,0,0.05)" }}>
      <div style={{ background: "linear-gradient(135deg, #f0fdf4, #dcfce7)", padding: "22px", textAlign: "center", fontSize: 50 }}>{product.image}</div>
      <div style={{ padding: "14px 18px 18px" }}>
        <div style={{ fontSize: 11, color: "#16a34a", fontWeight: 800, textTransform: "uppercase", marginBottom: 4, fontFamily: "sans-serif", letterSpacing: 0.5 }}>{product.category}</div>
        <div style={{ fontWeight: 700, color: "#14532d", fontSize: 15, marginBottom: 5, lineHeight: 1.35 }}>{product.name}</div>
        <div style={{ fontSize: 12, color: "#888", marginBottom: 10, lineHeight: 1.55, fontFamily: "sans-serif" }}>{product.description}</div>
        <div style={{ fontSize: 12, color: "#aaa", marginBottom: 12, fontFamily: "sans-serif" }}>{product.unit}</div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <div style={{ fontWeight: 900, color: "#14532d", fontSize: 19 }}>RWF {product.price.toLocaleString()}</div>
            <div style={{ fontSize: 11, fontFamily: "sans-serif", color: product.stock === 0 ? "#dc2626" : product.stock < 20 ? "#f59e0b" : "#16a34a", marginTop: 2 }}>
              {product.stock === 0 ? "❌ Out of stock" : product.stock < 20 ? `⚠️ Only ${product.stock} left` : `✅ ${product.stock} in stock`}
            </div>
          </div>
          <button onClick={onAdd} disabled={product.stock === 0}
            style={{ background: product.stock === 0 ? "#e5e7eb" : "#16a34a", color: product.stock === 0 ? "#999" : "#fff", border: "none", padding: "9px 16px", borderRadius: 10, fontWeight: 700, fontSize: 13, cursor: product.stock === 0 ? "not-allowed" : "pointer", fontFamily: "sans-serif", transition: "background 0.2s" }}>
            {product.stock === 0 ? "Sold Out" : "+ Add"}
          </button>
        </div>
      </div>
    </div>
  );
}
