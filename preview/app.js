const STORAGE_KEY = "stocksignal-preview-v1";

const initialState = {
  categories: [
    { id: "beverages", name: "Beverages", description: "Coffee, tea, and bottled drinks" },
    { id: "packaging", name: "Packaging", description: "Cups, boxes, and labels" },
    { id: "cleaning", name: "Cleaning", description: "Cleaning and sanitation supplies" },
    { id: "repair", name: "Repair parts", description: "Common replacement components" },
    { id: "office", name: "Office supplies", description: "Paper and daily office consumables" }
  ],
  products: [
    product("coffee", "Coffee Beans - House Blend", "BEV-COF-001", "beverages", "kg", 18.5, 6, "Whole beans for espresso and brewed coffee."),
    product("oat", "Oat Milk 1L", "BEV-OAT-012", "beverages", "pc", 5, 8, "Shelf-stable barista oat milk."),
    product("cups", "12 oz Paper Cups", "PKG-CUP-012", "packaging", "box", 2, 4, "Box of 500 compostable paper cups."),
    product("lids", "12 oz Cup Lids", "PKG-LID-012", "packaging", "box", 0, 3, "Matching lids for 12 oz hot cups."),
    product("labels", "Thermal Shipping Labels", "PKG-LBL-004", "packaging", "pack", 14, 5, "4 x 6 inch direct thermal labels."),
    product("sanitizer", "Food-safe Surface Sanitizer", "CLN-SAN-005", "cleaning", "L", 7.5, 5, "Concentrated sanitizer for food-contact surfaces."),
    product("gloves", "Nitrile Gloves - Medium", "CLN-GLV-M", "cleaning", "box", 11, 4, "Powder-free disposable gloves."),
    product("fuse", "5A Glass Fuse", "RPR-FUS-005", "repair", "pc", 3, 10, "Fast-blow replacement fuse."),
    product("paper", "A4 Copy Paper", "OFF-PAP-A4", "office", "pack", 22, 6, "500 sheets, 80 gsm."),
    { ...product("legacy", "Legacy Receipt Roll", "OFF-RCP-OLD", "office", "box", 0, 0, "Discontinued receipt-roll format."), archived: true }
  ],
  movements: []
};

const seededMovements = [
  ["coffee", "RECEIVED", 12.5, 18.5, "Supplier delivery", 1],
  ["oat", "SALE_OR_USAGE", -7, 5, "Daily café usage", 0],
  ["cups", "DAMAGED", -1, 2, "Water-damaged carton", 2],
  ["lids", "SALE_OR_USAGE", -3, 0, "Daily café usage", 3],
  ["sanitizer", "CORRECTION", 0.5, 7.5, "Physical count correction", 4],
  ["fuse", "DAMAGED", -2, 3, "Cracked during inspection", 5],
  ["labels", "RECEIVED", 10, 14, "Packaging restock", 6]
].map(([productId, type, delta, balance, reason, days], index) =>
  movement(`seed-${index}`, productId, type, delta, balance, reason, days)
);

initialState.movements = seededMovements;

let state = loadState();
let filters = { query: "", category: "all", status: "all", archived: "exclude" };
let submitting = false;

const app = document.querySelector("#app");
const globalSearch = document.querySelector("#global-search");
const productDialog = document.querySelector("#product-dialog");
const adjustDialog = document.querySelector("#adjust-dialog");
const categoryDialog = document.querySelector("#category-dialog");

function product(id, name, sku, categoryId, unit, stock, threshold, description) {
  return {
    id,
    name,
    sku,
    categoryId,
    unit,
    stock,
    threshold,
    description,
    archived: false,
    updatedAt: new Date().toISOString()
  };
}

function movement(id, productId, type, delta, balanceAfter, reason, daysAgo = 0) {
  const createdAt = new Date();
  createdAt.setDate(createdAt.getDate() - Number(daysAgo));
  return {
    id,
    productId,
    type,
    delta: Number(delta),
    balanceAfter: Number(balanceAfter),
    reason,
    notes: "",
    actor: daysAgo % 2 ? "Maya Santos" : "Noah Reyes",
    createdAt: createdAt.toISOString()
  };
}

function cloneInitialState() {
  return JSON.parse(JSON.stringify(initialState));
}

function loadState() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : cloneInitialState();
  } catch {
    return cloneInitialState();
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function id(prefix) {
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function categoryName(categoryId) {
  return state.categories.find((category) => category.id === categoryId)?.name ?? "Uncategorized";
}

function stockStatus(item) {
  if (item.archived) return "ARCHIVED";
  if (item.stock === 0) return "OUT";
  if (item.stock <= item.threshold) return "LOW";
  return "HEALTHY";
}

function statusBadge(item) {
  const status = stockStatus(item);
  const label = { HEALTHY: "Healthy", LOW: "Low stock", OUT: "Out of stock", ARCHIVED: "Archived" }[status];
  return `<span class="badge badge-${status.toLowerCase()}">${label}</span>`;
}

function formatQuantity(value) {
  return Number(value).toLocaleString(undefined, { maximumFractionDigits: 3 });
}

function formatDate(value) {
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

function movementLabel(type) {
  return {
    INITIAL_STOCK: "Initial stock",
    RECEIVED: "Received",
    SALE_OR_USAGE: "Sale or usage",
    DAMAGED: "Damaged",
    LOST: "Lost",
    RETURNED: "Returned",
    CORRECTION: "Correction"
  }[type] ?? type;
}

function activeView() {
  const requested = location.hash.replace("#", "");
  return ["dashboard", "products", "low-stock", "history", "categories", "settings"].includes(requested)
    ? requested
    : "dashboard";
}

function pageHeader(kicker, title, description, actions = "") {
  return `
    <div class="page-header">
      <div>
        <div class="kicker">${escapeHtml(kicker)}</div>
        <h1 class="page-title">${escapeHtml(title)}</h1>
        <p class="page-description">${escapeHtml(description)}</p>
      </div>
      ${actions ? `<div class="actions">${actions}</div>` : ""}
    </div>`;
}

function render() {
  const view = activeView();
  document.querySelectorAll("[data-view]").forEach((link) => {
    link.classList.toggle("active", link.dataset.view === view);
  });
  if (view === "dashboard") renderDashboard();
  if (view === "products") renderProducts();
  if (view === "low-stock") renderLowStock();
  if (view === "history") renderHistory();
  if (view === "categories") renderCategories();
  if (view === "settings") renderSettings();
}

function renderDashboard() {
  const active = state.products.filter((item) => !item.archived);
  const alerts = active.filter((item) => ["LOW", "OUT"].includes(stockStatus(item))).sort((a, b) => a.stock - b.stock);
  const recent = state.movements.slice(0, 6);
  const categoryCounts = state.categories
    .map((category) => ({
      name: category.name,
      count: active.filter((item) => item.categoryId === category.id).length
    }))
    .filter((item) => item.count)
    .sort((a, b) => b.count - a.count);
  const maxCategory = Math.max(...categoryCounts.map((item) => item.count), 1);
  const received = state.movements.filter((item) => item.delta > 0).reduce((sum, item) => sum + item.delta, 0);
  const removed = Math.abs(state.movements.filter((item) => item.delta < 0).reduce((sum, item) => sum + item.delta, 0));

  app.innerHTML = `<div class="page">
    ${pageHeader(
      "Northstar Supply",
      "Inventory overview",
      "Current stock health, recent movement activity, and items that need attention.",
      '<a class="button button-secondary" href="#history">View history</a><button class="button button-primary" type="button" data-action="add-product">Add product</button>'
    )}
    <div class="metric-grid">
      ${metricCard("Total products", active.length, "Active products in this location")}
      ${metricCard("Units in stock", formatQuantity(active.reduce((sum, item) => sum + item.stock, 0)), "Sum across all active products")}
      ${metricCard("Low stock", alerts.filter((item) => stockStatus(item) === "LOW").length, "At or below reorder threshold")}
      ${metricCard("Out of stock", alerts.filter((item) => stockStatus(item) === "OUT").length, "Products with zero available units")}
    </div>
    <div class="dashboard-grid">
      <div class="stack">
        <section class="card">
          <div class="card-header"><h2 class="card-title">Stock alerts</h2><a href="#low-stock">View all</a></div>
          <div class="card-body">${alerts.length ? `<div class="alert-list">${alerts.slice(0, 5).map(alertRow).join("")}</div>` : emptyState("Inventory is healthy", "No active product is at or below its low-stock threshold.")}</div>
        </section>
        <section class="card">
          <div class="card-header"><h2 class="card-title">Recent adjustments</h2><a href="#history">Full history</a></div>
          <div class="card-body">${movementList(recent)}</div>
        </section>
      </div>
      <div class="stack">
        <section class="card">
          <div class="card-header"><h2 class="card-title">Movement totals</h2></div>
          <div class="card-body definition-grid">
            <div class="definition"><dt>Stock received</dt><dd class="positive">+${formatQuantity(received)}</dd></div>
            <div class="definition"><dt>Stock removed</dt><dd class="negative">−${formatQuantity(removed)}</dd></div>
          </div>
        </section>
        <section class="card">
          <div class="card-header"><h2 class="card-title">Products by category</h2></div>
          <div class="card-body category-bar">
            ${categoryCounts.map((item) => `<div class="category-row"><span>${escapeHtml(item.name)}</span><div class="bar-track"><div class="bar-fill" style="width:${Math.max(8, item.count / maxCategory * 100)}%"></div></div><strong>${item.count}</strong></div>`).join("")}
          </div>
        </section>
        <section class="card"><div class="card-body"><div class="notice notice-info"><strong>Browser-local preview is active.</strong> Try creating products, adjusting stock, and filtering history. Your changes stay on this device.</div></div></section>
      </div>
    </div>
  </div>`;
}

function metricCard(label, value, note) {
  return `<section class="card metric-card"><div class="metric-label">${escapeHtml(label)}</div><div class="metric-value">${escapeHtml(value)}</div><div class="metric-note">${escapeHtml(note)}</div></section>`;
}

function alertRow(item) {
  return `<div class="alert-row"><div><strong>${escapeHtml(item.name)}</strong><span>${formatQuantity(item.stock)} ${escapeHtml(item.unit)} remaining · threshold ${formatQuantity(item.threshold)}</span></div>${statusBadge(item)}</div>`;
}

function renderProducts() {
  const categoryOptions = state.categories.map((item) => `<option value="${escapeHtml(item.id)}"${filters.category === item.id ? " selected" : ""}>${escapeHtml(item.name)}</option>`).join("");
  const visible = state.products
    .filter((item) => filters.archived === "include" || (filters.archived === "only" ? item.archived : !item.archived))
    .filter((item) => filters.category === "all" || item.categoryId === filters.category)
    .filter((item) => filters.status === "all" || stockStatus(item).toLowerCase() === filters.status)
    .filter((item) => `${item.name} ${item.sku} ${item.description}`.toLowerCase().includes(filters.query.toLowerCase()))
    .sort((a, b) => a.name.localeCompare(b.name));

  app.innerHTML = `<div class="page">
    ${pageHeader(
      "Catalog",
      "Products",
      "Search, filter, edit, archive, and adjust every tracked item.",
      '<button class="button button-primary" type="button" data-action="add-product">Add product</button>'
    )}
    <section class="card">
      <div class="filters">
        <input class="input" id="product-filter-query" type="search" placeholder="Search name or SKU" value="${escapeHtml(filters.query)}" />
        <select class="select" id="product-filter-category"><option value="all">All categories</option>${categoryOptions}</select>
        <select class="select" id="product-filter-status">
          <option value="all"${filters.status === "all" ? " selected" : ""}>All stock states</option>
          <option value="healthy"${filters.status === "healthy" ? " selected" : ""}>Healthy</option>
          <option value="low"${filters.status === "low" ? " selected" : ""}>Low stock</option>
          <option value="out"${filters.status === "out" ? " selected" : ""}>Out of stock</option>
        </select>
        <select class="select" id="product-filter-archived">
          <option value="exclude"${filters.archived === "exclude" ? " selected" : ""}>Active only</option>
          <option value="include"${filters.archived === "include" ? " selected" : ""}>Include archived</option>
          <option value="only"${filters.archived === "only" ? " selected" : ""}>Archived only</option>
        </select>
      </div>
      ${visible.length ? productTable(visible) : emptyState("No products found", "Try clearing a filter or add a new product.")}
    </section>
  </div>`;
}

function productTable(products) {
  return `<div class="table-wrap"><table class="table">
    <thead><tr><th>Product</th><th>Category</th><th>Stock</th><th>Threshold</th><th>Status</th><th><span class="sr-only">Actions</span></th></tr></thead>
    <tbody>${products.map((item) => `<tr>
      <td><div class="product-name">${escapeHtml(item.name)}</div><div class="product-meta">${escapeHtml(item.sku)}</div></td>
      <td>${escapeHtml(categoryName(item.categoryId))}</td>
      <td class="numeric">${formatQuantity(item.stock)} ${escapeHtml(item.unit)}</td>
      <td class="numeric">${formatQuantity(item.threshold)}</td>
      <td>${statusBadge(item)}</td>
      <td><div class="row-actions">
        ${item.archived ? "" : `<button class="button button-secondary button-small" type="button" data-action="adjust" data-id="${escapeHtml(item.id)}">Adjust</button><button class="button button-secondary button-small" type="button" data-action="edit" data-id="${escapeHtml(item.id)}">Edit</button>`}
        <button class="button ${item.archived ? "button-secondary" : "button-danger"} button-small" type="button" data-action="${item.archived ? "restore" : "archive"}" data-id="${escapeHtml(item.id)}">${item.archived ? "Restore" : "Archive"}</button>
      </div></td>
    </tr>`).join("")}</tbody>
  </table></div>`;
}

function renderLowStock() {
  const items = state.products
    .filter((item) => !item.archived && ["LOW", "OUT"].includes(stockStatus(item)))
    .sort((a, b) => a.stock - b.stock);
  app.innerHTML = `<div class="page">
    ${pageHeader("Attention queue", "Low-stock alerts", "Items at or below their reorder threshold, sorted by urgency.", '<a class="button button-secondary" href="#products">All products</a>')}
    <section class="card">${items.length ? productTable(items) : emptyState("Inventory is healthy", "No products currently need attention.")}</section>
  </div>`;
}

function renderHistory() {
  app.innerHTML = `<div class="page">
    ${pageHeader("Audit trail", "Inventory history", "Append-only stock movements with resulting balances and actor details.")}
    <section class="card">
      <div class="card-header"><h2 class="card-title">${state.movements.length} recorded movements</h2></div>
      <div class="card-body">${movementList(state.movements)}</div>
    </section>
  </div>`;
}

function movementList(items) {
  if (!items.length) return emptyState("No movement history", "Stock adjustments will appear here.");
  return `<ol class="movement-list">${items.map((item) => {
    const productItem = state.products.find((productValue) => productValue.id === item.productId);
    return `<li class="movement-item">
      <div class="movement-icon">${item.delta >= 0 ? "+" : "−"}</div>
      <div>
        <div class="movement-title">${escapeHtml(productItem?.name ?? "Archived product")} · ${escapeHtml(movementLabel(item.type))}</div>
        <div class="movement-detail">${escapeHtml(item.reason)} · balance ${formatQuantity(item.balanceAfter)} · ${escapeHtml(item.actor)} · ${formatDate(item.createdAt)}</div>
      </div>
      <div class="movement-qty ${item.delta >= 0 ? "positive" : "negative"}">${item.delta >= 0 ? "+" : "−"}${formatQuantity(Math.abs(item.delta))}</div>
    </li>`;
  }).join("")}</ol>`;
}

function renderCategories() {
  app.innerHTML = `<div class="page">
    ${pageHeader("Organization", "Categories", "Group products for faster filtering and clearer reporting.", '<button class="button button-primary" type="button" data-action="add-category">Add category</button>')}
    <div class="category-cards">
      ${state.categories.map((category) => {
        const count = state.products.filter((item) => !item.archived && item.categoryId === category.id).length;
        return `<section class="card category-card"><h2>${escapeHtml(category.name)}</h2><p>${escapeHtml(category.description || "No description")}</p><span class="badge badge-healthy">${count} active product${count === 1 ? "" : "s"}</span></section>`;
      }).join("")}
    </div>
  </div>`;
}

function renderSettings() {
  app.innerHTML = `<div class="page">
    ${pageHeader("Preview controls", "Settings", "Manage the local interactive preview state.")}
    <section class="card">
      <div class="card-header"><h2 class="card-title">Demo data</h2></div>
      <div class="card-body stack">
        <div class="notice notice-info">This GitHub Pages preview stores changes in local browser storage. The full repository uses authenticated API routes with SQLite or PostgreSQL.</div>
        <div><button class="button button-danger" type="button" data-action="reset-demo">Reset demo data</button></div>
      </div>
    </section>
  </div>`;
}

function emptyState(title, description) {
  return `<div class="empty"><h2>${escapeHtml(title)}</h2><p>${escapeHtml(description)}</p></div>`;
}

function populateCategorySelect(selected = "") {
  const select = document.querySelector("#product-category");
  select.innerHTML = `<option value="">Uncategorized</option>${state.categories.map((item) => `<option value="${escapeHtml(item.id)}"${selected === item.id ? " selected" : ""}>${escapeHtml(item.name)}</option>`).join("")}`;
}

function openProductDialog(productId = "") {
  const item = state.products.find((productValue) => productValue.id === productId);
  document.querySelector("#product-dialog-title").textContent = item ? "Edit product" : "Add product";
  document.querySelector("#product-id").value = item?.id ?? "";
  document.querySelector("#product-name").value = item?.name ?? "";
  document.querySelector("#product-sku").value = item?.sku ?? "";
  document.querySelector("#product-unit").value = item?.unit ?? "pc";
  document.querySelector("#product-threshold").value = item?.threshold ?? 0;
  document.querySelector("#product-stock").value = 0;
  document.querySelector("#product-description").value = item?.description ?? "";
  document.querySelector("#initial-stock-field").hidden = Boolean(item);
  document.querySelector("#product-error").textContent = "";
  populateCategorySelect(item?.categoryId ?? "");
  productDialog.showModal();
}

function openAdjustDialog(productId) {
  const item = state.products.find((productValue) => productValue.id === productId && !productValue.archived);
  if (!item) return;
  document.querySelector("#adjust-product-id").value = item.id;
  document.querySelector("#adjust-dialog-title").textContent = `Adjust ${item.name}`;
  document.querySelector("#adjust-current").innerHTML = `Current balance: <strong>${formatQuantity(item.stock)} ${escapeHtml(item.unit)}</strong>`;
  document.querySelector("#adjust-type").value = "RECEIVED";
  document.querySelector("#adjust-quantity").value = "";
  document.querySelector("#adjust-reason").value = "";
  document.querySelector("#adjust-notes").value = "";
  document.querySelector("#adjust-error").textContent = "";
  adjustDialog.showModal();
}

function toast(message) {
  document.querySelector(".toast")?.remove();
  const element = document.createElement("div");
  element.className = "toast";
  element.textContent = message;
  document.body.append(element);
  setTimeout(() => element.remove(), 2600);
}

document.addEventListener("click", (event) => {
  const closeButton = event.target.closest("[data-close-dialog]");
  if (closeButton) {
    closeButton.closest("dialog")?.close();
    return;
  }
  const target = event.target.closest("[data-action]");
  if (!target) return;
  const { action, id: productId } = target.dataset;
  if (action === "add-product") openProductDialog();
  if (action === "edit") openProductDialog(productId);
  if (action === "adjust") openAdjustDialog(productId);
  if (action === "add-category") {
    document.querySelector("#category-form").reset();
    document.querySelector("#category-error").textContent = "";
    categoryDialog.showModal();
  }
  if (action === "archive" || action === "restore") {
    const item = state.products.find((productValue) => productValue.id === productId);
    if (!item) return;
    item.archived = action === "archive";
    item.updatedAt = new Date().toISOString();
    saveState();
    render();
    toast(item.archived ? `${item.name} archived.` : `${item.name} restored.`);
  }
  if (action === "reset-demo") {
    state = cloneInitialState();
    saveState();
    render();
    toast("Demo data restored.");
  }
});

document.querySelector("#product-form").addEventListener("submit", (event) => {
  event.preventDefault();
  if (submitting) return;
  submitting = true;
  const productId = document.querySelector("#product-id").value;
  const name = document.querySelector("#product-name").value.trim();
  const sku = document.querySelector("#product-sku").value.trim().toUpperCase();
  const duplicate = state.products.some((item) => item.sku.toUpperCase() === sku && item.id !== productId);
  if (duplicate) {
    document.querySelector("#product-error").textContent = "A product with this SKU already exists.";
    submitting = false;
    return;
  }
  const values = {
    name,
    sku,
    categoryId: document.querySelector("#product-category").value,
    unit: document.querySelector("#product-unit").value,
    threshold: Number(document.querySelector("#product-threshold").value),
    description: document.querySelector("#product-description").value.trim(),
    updatedAt: new Date().toISOString()
  };
  if (productId) {
    const item = state.products.find((productValue) => productValue.id === productId);
    Object.assign(item, values);
  } else {
    const stock = Number(document.querySelector("#product-stock").value);
    const item = { id: id("product"), ...values, stock, archived: false };
    state.products.push(item);
    if (stock > 0) {
      state.movements.unshift({
        id: id("movement"),
        productId: item.id,
        type: "INITIAL_STOCK",
        delta: stock,
        balanceAfter: stock,
        reason: "Initial stock",
        notes: "",
        actor: "Maya Santos",
        createdAt: new Date().toISOString()
      });
    }
  }
  saveState();
  productDialog.close();
  submitting = false;
  render();
  toast(productId ? "Product updated." : "Product created.");
});

document.querySelector("#adjust-form").addEventListener("submit", (event) => {
  event.preventDefault();
  if (submitting) return;
  submitting = true;
  const productId = document.querySelector("#adjust-product-id").value;
  const item = state.products.find((productValue) => productValue.id === productId && !productValue.archived);
  const type = document.querySelector("#adjust-type").value;
  const quantity = Number(document.querySelector("#adjust-quantity").value);
  const positiveTypes = ["RECEIVED", "RETURNED"];
  const delta = positiveTypes.includes(type) ? quantity : -quantity;
  const nextStock = Number((item.stock + delta).toFixed(3));
  if (nextStock < 0) {
    document.querySelector("#adjust-error").textContent = `This movement would make stock negative. Maximum removable quantity is ${formatQuantity(item.stock)}.`;
    submitting = false;
    return;
  }
  item.stock = nextStock;
  item.updatedAt = new Date().toISOString();
  state.movements.unshift({
    id: id("movement"),
    productId,
    type,
    delta,
    balanceAfter: nextStock,
    reason: document.querySelector("#adjust-reason").value.trim(),
    notes: document.querySelector("#adjust-notes").value.trim(),
    actor: "Maya Santos",
    createdAt: new Date().toISOString()
  });
  saveState();
  adjustDialog.close();
  submitting = false;
  render();
  toast("Stock movement recorded.");
});

document.querySelector("#category-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const name = document.querySelector("#category-name").value.trim();
  if (state.categories.some((item) => item.name.toLowerCase() === name.toLowerCase())) {
    document.querySelector("#category-error").textContent = "A category with this name already exists.";
    return;
  }
  state.categories.push({
    id: id("category"),
    name,
    description: document.querySelector("#category-description").value.trim()
  });
  saveState();
  categoryDialog.close();
  render();
  toast("Category added.");
});

globalSearch.addEventListener("input", () => {
  filters.query = globalSearch.value;
  if (activeView() !== "products") location.hash = "products";
  else renderProducts();
});

app.addEventListener("input", (event) => {
  if (event.target.id !== "product-filter-query") return;
  filters.query = event.target.value;
  globalSearch.value = filters.query;
  renderProducts();
  document.querySelector("#product-filter-query")?.focus();
});

app.addEventListener("change", (event) => {
  const map = {
    "product-filter-category": "category",
    "product-filter-status": "status",
    "product-filter-archived": "archived"
  };
  const key = map[event.target.id];
  if (!key) return;
  filters[key] = event.target.value;
  renderProducts();
});

window.addEventListener("hashchange", render);
render();
