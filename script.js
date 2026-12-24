// ---------- Opening hours ----------
// Museum time is East Africa Time (UTC+3), whatever the visitor's device is set to.
const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];
const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

// Defaults are used until (or if) the server's settings cannot be loaded.
let settings = {
  mode: "auto",
  hours: {
    0: { open: "11:00", close: "16:00" }, 1: null,
    2: { open: "09:00", close: "17:00" }, 3: { open: "09:00", close: "17:00" },
    4: { open: "09:00", close: "17:00" }, 5: { open: "09:00", close: "17:00" },
    6: { open: "10:00", close: "16:00" }
  }
};

function museumNow() {
  const d = new Date(Date.now() + 3 * 60 * 60 * 1000);
  return { day: d.getUTCDay(), minutes: d.getUTCHours() * 60 + d.getUTCMinutes(), date: d.toISOString().slice(0, 10) };
}

const toMinutes = t => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
const hoursFor = day => settings.hours[day] || null;

function format12(t) {
  const [h, m] = t.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
}

function renderHours() {
  const body = document.getElementById("hours-body");
  body.innerHTML = "";
  DAY_ORDER.forEach(day => {
    const h = hoursFor(day);
    const row = body.insertRow();
    row.dataset.day = day;
    row.insertCell().textContent = DAY_NAMES[day];
    row.insertCell().textContent = h ? `${format12(h.open)} - ${format12(h.close)}` : "Closed";
  });
}

function isOpenNow() {
  if (settings.mode === "open") return true;
  if (settings.mode === "closed") return false;
  const now = museumNow();
  const h = hoursFor(now.day);
  return h !== null && now.minutes >= toMinutes(h.open) && now.minutes < toMinutes(h.close);
}

function updateStatus() {
  const open = isOpenNow();
  const status = document.getElementById("status");
  status.textContent = open ? "Open now" : "Closed";
  status.className = "status " + (open ? "open" : "closed");
  const today = museumNow().day;
  document.querySelectorAll("#hours-body tr").forEach(row => {
    row.classList.toggle("today", Number(row.dataset.day) === today);
  });
}

async function loadSettings() {
  try {
    const res = await fetch("/api/settings");
    if (res.ok) settings = await res.json();
  } catch (e) { /* keep the defaults */ }
  renderHours();
  updateStatus();
  form.date.min = museumNow().date;
}

setInterval(updateStatus, 30000);
setInterval(loadSettings, 5 * 60 * 1000); // pick up admin changes

// ---------- Image slider ----------
const slides = document.querySelectorAll(".slide");
const dotsBox = document.querySelector(".dots");
let current = 0;
let timer;

slides.forEach((_, i) => {
  const dot = document.createElement("button");
  dot.type = "button";
  dot.setAttribute("aria-label", `Go to slide ${i + 1}`);
  dot.addEventListener("click", () => { showSlide(i); restartTimer(); });
  dotsBox.appendChild(dot);
});

function showSlide(index) {
  current = (index + slides.length) % slides.length;
  slides.forEach((s, i) => s.classList.toggle("active", i === current));
  [...dotsBox.children].forEach((d, i) => d.classList.toggle("active", i === current));
}

function restartTimer() {
  clearInterval(timer);
  timer = setInterval(() => showSlide(current + 1), 5000);
}

document.querySelector(".prev").addEventListener("click", () => { showSlide(current - 1); restartTimer(); });
document.querySelector(".next").addEventListener("click", () => { showSlide(current + 1); restartTimer(); });
showSlide(0);
restartTimer();

// ---------- Booking form ----------
const form = document.getElementById("booking");
const fields = ["name", "email", "phone", "date", "time", "visitors"];
const successBox = document.getElementById("success");
const formError = document.getElementById("form-error");

// Quick checks in the browser. The server repeats them, so they cannot be skipped.
const checks = {
  name: v => v.length >= 2 ? "" : "Enter your full name.",
  email: v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? "" : "Enter a valid email address.",
  phone: v => /^(?:\+254|0)[17]\d{8}$/.test(v.replace(/\s/g, "")) ? "" : "Enter a Kenyan number, e.g. 0712345678.",
  date: v => {
    if (!v) return "Choose a date.";
    if (v < museumNow().date) return "The date cannot be in the past.";
    if (!hoursFor(new Date(v).getUTCDay())) return "We are closed on that day.";
    return "";
  },
  time: v => {
    if (!v) return "Choose a time.";
    const date = form.date.value;
    const hours = date && hoursFor(new Date(date).getUTCDay());
    if (!hours) return "";
    if (v < hours.open || v >= hours.close) return `Choose a time from ${hours.open} to before ${hours.close}.`;
    const now = museumNow();
    if (date === now.date && toMinutes(v) <= now.minutes) return "That time has already passed.";
    return "";
  },
  visitors: v => Number.isInteger(Number(v)) && v >= 1 && v <= 20 ? "" : "Enter a whole number from 1 to 20."
};

function showError(id, message) {
  const input = document.getElementById(id);
  document.getElementById(id + "-error").textContent = message;
  input.classList.toggle("invalid", message !== "");
  input.setAttribute("aria-invalid", message !== "");
}

function validate(id) {
  const message = checks[id](document.getElementById(id).value.trim());
  showError(id, message);
  return message === "";
}

fields.forEach(id => {
  document.getElementById(id).addEventListener("input", () => {
    successBox.textContent = "";
    formError.textContent = "";
    if (document.getElementById(id).classList.contains("invalid")) validate(id);
  });
});

form.addEventListener("submit", async event => {
  event.preventDefault();
  successBox.textContent = "";
  formError.textContent = "";

  const results = fields.map(validate);
  if (results.includes(false)) {
    document.getElementById(fields[results.indexOf(false)]).focus();
    return;
  }

  const button = document.getElementById("book-btn");
  button.disabled = true;
  button.textContent = "Saving...";
  try {
    const res = await fetch("/api/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(fields.map(id => [id, form.elements[id].value.trim()])))
    });
    const data = await res.json().catch(() => ({}));

    if (res.status === 201) {
      successBox.textContent = `Thank you, ${form.elements.name.value.trim()}! Your visit is booked for ${form.date.value} at ${form.time.value}. Your booking reference is ${data.id}.`;
      form.reset();
    } else if (data.errors) {
      Object.entries(data.errors).forEach(([id, message]) => showError(id, message));
    } else {
      formError.textContent = data.error || "Could not save your booking. Please try again.";
    }
  } catch (e) {
    formError.textContent = "Could not reach the server. Check your connection and try again.";
  } finally {
    button.disabled = false;
    button.textContent = "Book visit";
  }
});

loadSettings();
