const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];
const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const $ = id => document.getElementById(id);

let token = null;
try { token = sessionStorage.getItem("admin-token"); } catch (e) {}
let bookings = [];

async function api(path, options = {}) {
  const res = await fetch(path, {
    ...options,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: "Bearer " + token } : {}) }
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && token) logout();
  return { ok: res.ok, status: res.status, data };
}

function showDashboard(show) {
  $("login-view").classList.toggle("hidden", show);
  $("dashboard").classList.toggle("hidden", !show);
}

function logout() {
  token = null;
  try { sessionStorage.removeItem("admin-token"); } catch (e) {}
  showDashboard(false);
}

// ---------- Login ----------
$("login-form").addEventListener("submit", async event => {
  event.preventDefault();
  $("login-error").textContent = "";
  const { ok, data } = await api("/api/login", { method: "POST", body: JSON.stringify({ password: $("password").value }) });
  if (!ok) { $("login-error").textContent = data.error || "Could not log in."; return; }
  token = data.token;
  try { sessionStorage.setItem("admin-token", token); } catch (e) {}
  $("password").value = "";
  start();
});
$("logout").addEventListener("click", logout);

// ---------- Bookings ----------
// Booking details come from visitors, so they are always inserted as text, never as HTML.
function renderBookings() {
  const q = $("search").value.trim().toLowerCase();
  const shown = bookings.filter(b => !q || [b.id, b.name, b.email, b.phone].join(" ").toLowerCase().includes(q));
  const body = $("bookings-body");
  body.innerHTML = "";
  shown.forEach(b => {
    const row = body.insertRow();
    [b.id, b.name, b.email, b.phone, b.date, b.time, b.visitors].forEach(v => { row.insertCell().textContent = v; });
    const del = document.createElement("button");
    del.type = "button";
    del.className = "btn danger";
    del.textContent = "Delete";
    del.addEventListener("click", () => removeBooking(b));
    row.insertCell().appendChild(del);
  });
  $("count").textContent = bookings.length;
  $("no-bookings").classList.toggle("hidden", shown.length > 0);
}

async function loadBookings() {
  const { ok, data } = await api("/api/bookings");
  if (!ok) return;
  bookings = data.bookings;
  $("storage-warning").classList.toggle("hidden", data.persistent);
  renderBookings();
}

async function removeBooking(b) {
  if (!confirm(`Delete the booking for ${b.name} on ${b.date}?`)) return;
  const { ok } = await api("/api/bookings?id=" + encodeURIComponent(b.id), { method: "DELETE" });
  if (ok) loadBookings();
}

$("search").addEventListener("input", renderBookings);
$("refresh").addEventListener("click", loadBookings);

// CSV cells starting with = + - @ can run as formulas in Excel, so they get a leading apostrophe.
function csvCell(value) {
  let s = String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return '"' + s.replace(/"/g, '""') + '"';
}

$("export").addEventListener("click", () => {
  const head = ["Reference", "Name", "Email", "Phone", "Date", "Time", "Visitors", "Booked at"];
  const rows = bookings.map(b => [b.id, b.name, b.email, b.phone, b.date, b.time, b.visitors, b.created]);
  const csv = [head, ...rows].map(r => r.map(csvCell).join(",")).join("\r\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  link.download = "bookings.csv";
  link.click();
  URL.revokeObjectURL(link.href);
});

// ---------- Settings ----------
function buildSettingsGrid() {
  const grid = $("settings-grid");
  grid.innerHTML = "";
  DAY_ORDER.forEach(day => {
    const label = document.createElement("strong");
    label.textContent = DAY_NAMES[day];
    const openBox = document.createElement("label");
    const check = document.createElement("input");
    check.type = "checkbox";
    check.id = `open-${day}`;
    openBox.append(check, " Open");
    const from = document.createElement("input");
    from.type = "time"; from.id = `from-${day}`; from.setAttribute("aria-label", DAY_NAMES[day] + " opens");
    const to = document.createElement("input");
    to.type = "time"; to.id = `to-${day}`; to.setAttribute("aria-label", DAY_NAMES[day] + " closes");
    check.addEventListener("change", () => { from.disabled = to.disabled = !check.checked; });
    grid.append(label, openBox, from, to);
  });
}

async function loadSettings() {
  const { data } = await api("/api/settings");
  $("mode").value = data.mode;
  DAY_ORDER.forEach(day => {
    const h = data.hours[day];
    $(`open-${day}`).checked = Boolean(h);
    $(`from-${day}`).value = h ? h.open : "09:00";
    $(`to-${day}`).value = h ? h.close : "17:00";
    $(`from-${day}`).disabled = $(`to-${day}`).disabled = !h;
  });
}

$("settings-form").addEventListener("submit", async event => {
  event.preventDefault();
  const hours = {};
  DAY_ORDER.forEach(day => {
    hours[day] = $(`open-${day}`).checked ? { open: $(`from-${day}`).value, close: $(`to-${day}`).value } : null;
  });
  const { ok, data } = await api("/api/settings", { method: "PUT", body: JSON.stringify({ mode: $("mode").value, hours }) });
  $("settings-msg").textContent = ok ? "Saved. The website now uses these settings." : data.error || "Could not save.";
  $("settings-msg").className = "msg " + (ok ? "ok" : "bad");
});

// ---------- Start ----------
function start() {
  showDashboard(true);
  loadBookings();
  loadSettings();
}

buildSettingsGrid();
if (token) start();
