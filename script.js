// ---------- Opening hours ----------
// Museum time is East Africa Time (UTC+3), whatever the visitor's device is set to.
function museumNow() {
  const d = new Date(Date.now() + 3 * 60 * 60 * 1000);
  return {
    day: d.getUTCDay(),
    minutes: d.getUTCHours() * 60 + d.getUTCMinutes(),
    date: d.toISOString().slice(0, 10)
  };
}

function toMinutes(time) {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

// Returns { open, close } for a day (0 = Sunday), or null if closed all day.
function hoursFor(day) {
  const row = document.querySelector(`tr[data-day="${day}"]`);
  return row.dataset.open ? { open: row.dataset.open, close: row.dataset.close } : null;
}

function updateStatus() {
  const now = museumNow();
  const hours = hoursFor(now.day);
  const isOpen = hours !== null &&
    now.minutes >= toMinutes(hours.open) &&
    now.minutes < toMinutes(hours.close);

  const status = document.getElementById("status");
  status.textContent = isOpen ? "Open now" : "Closed";
  status.className = "status " + (isOpen ? "open" : "closed");

  document.querySelectorAll("tr[data-day]").forEach(row => {
    row.classList.toggle("today", Number(row.dataset.day) === now.day);
  });
}

updateStatus();
setInterval(updateStatus, 30000);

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
form.date.min = museumNow().date;

// Each check returns an error message, or "" if the value is fine.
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

function validate(id) {
  const input = document.getElementById(id);
  const message = checks[id](input.value.trim());
  document.getElementById(id + "-error").textContent = message;
  input.classList.toggle("invalid", message !== "");
  input.setAttribute("aria-invalid", message !== "");
  return message === "";
}

fields.forEach(id => {
  document.getElementById(id).addEventListener("input", () => {
    document.getElementById("success").textContent = "";
    if (document.getElementById(id).classList.contains("invalid")) validate(id);
  });
});

form.addEventListener("submit", event => {
  event.preventDefault();
  const results = fields.map(validate);
  const success = document.getElementById("success");

  if (results.includes(false)) {
    success.textContent = "";
    document.getElementById(fields[results.indexOf(false)]).focus();
    return;
  }

  success.textContent = `Thank you, ${form.elements.name.value.trim()}! Your details are valid for ${form.date.value} at ${form.time.value}. (Demo: nothing is sent.)`;
  form.reset();
});
