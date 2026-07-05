/* =============================================================================
   script.js — AI Nutrition Agent frontend logic
   Handles: tab routing, chat, BMI calculator, meal planner, dashboard
============================================================================= */

"use strict";

// ── State ─────────────────────────────────────────────────────────────────
const state = {
  history: [],       // [ {role:"user"|"assistant", content:""}, ... ]
  lastBmi: null,     // last BMI result for dashboard
};

// ── Helpers ───────────────────────────────────────────────────────────────

/** Sanitise user text for display (no HTML injection). */
function escapeHtml(str) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/** Scroll chat window to bottom. */
function scrollToBottom() {
  const el = document.getElementById("chatMessages");
  el.scrollTop = el.scrollHeight;
}

/** Show / hide a loading spinner button state. */
function setBtnLoading(btn, loading, originalHTML) {
  if (loading) {
    btn.disabled = true;
    btn.innerHTML = `<span class="spinner-border spinner-border-sm me-1"></span> Loading…`;
  } else {
    btn.disabled = false;
    btn.innerHTML = originalHTML;
  }
}

// ── Tab routing ───────────────────────────────────────────────────────────

function activateTab(tabId) {
  // Hide all panes
  document.querySelectorAll(".tab-pane").forEach(p => p.classList.add("d-none"));
  // Show target
  const pane = document.getElementById(`tab-${tabId}`);
  if (pane) pane.classList.remove("d-none");

  // Update desktop nav
  document.querySelectorAll("#mainTabs .nav-link").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.tab === tabId);
  });

  // Update mobile nav
  document.querySelectorAll("#mobileMenu button[data-tab]").forEach(btn => {
    btn.className = btn.dataset.tab === tabId
      ? "btn btn-sm btn-success"
      : "btn btn-sm btn-outline-secondary";
  });
}

document.querySelectorAll("[data-tab]").forEach(btn => {
  btn.addEventListener("click", () => {
    activateTab(btn.dataset.tab);
    // close mobile menu if open
    document.getElementById("mobileMenu").classList.add("d-none");
  });
});

// Mobile menu toggle
document.getElementById("mobileMenuBtn").addEventListener("click", () => {
  document.getElementById("mobileMenu").classList.toggle("d-none");
});

// ── Dark mode ─────────────────────────────────────────────────────────────

const darkBtn = document.getElementById("darkModeBtn");
const htmlEl  = document.documentElement;

function applyTheme(dark) {
  htmlEl.setAttribute("data-bs-theme", dark ? "dark" : "light");
  darkBtn.innerHTML = dark
    ? `<i class="bi bi-sun"></i>`
    : `<i class="bi bi-moon-stars"></i>`;
  localStorage.setItem("nb-dark", dark ? "1" : "0");
}

// Restore preference
applyTheme(localStorage.getItem("nb-dark") === "1");

darkBtn.addEventListener("click", () => {
  applyTheme(htmlEl.getAttribute("data-bs-theme") !== "dark");
});

// ── Chat ──────────────────────────────────────────────────────────────────

/**
 * Append a message bubble to the chat window.
 * @param {"user"|"bot"} role
 * @param {string} content  Raw text (bot messages rendered as markdown)
 * @param {boolean} typing  Show typing dots instead of content
 * @returns {HTMLElement}   The bubble element
 */
function appendMessage(role, content, typing = false) {
  const container = document.getElementById("chatMessages");

  const wrap = document.createElement("div");
  wrap.className = `chat-msg ${role}`;

  const avatar = document.createElement("div");
  avatar.className = "chat-avatar";
  avatar.textContent = role === "user" ? "🙂" : "🥗";

  const bubble = document.createElement("div");
  bubble.className = "chat-bubble";

  if (typing) {
    bubble.innerHTML = `<span class="typing-dots"><span></span><span></span><span></span></span>`;
  } else if (role === "bot") {
    // Render markdown via marked.js
    bubble.innerHTML = marked.parse(content);
  } else {
    bubble.textContent = content;
  }

  wrap.appendChild(avatar);
  wrap.appendChild(bubble);
  container.appendChild(wrap);
  scrollToBottom();
  return bubble;
}

/** Send user message to /api/chat and stream the reply. */
async function sendMessage() {
  const input = document.getElementById("userInput");
  const text  = input.value.trim();
  if (!text) return;

  input.value = "";
  input.style.height = "auto";

  // Show user bubble
  appendMessage("user", text);

  // Push to history
  state.history.push({ role: "user", content: text });

  // Show typing indicator
  const typingBubble = appendMessage("bot", "", true);

  try {
    const res  = await fetch("/api/chat", {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ message: text, history: state.history }),
    });
    const data = await res.json();

    const reply = data.reply || data.error || "Sorry, something went wrong.";

    // Replace typing bubble with actual reply
    typingBubble.innerHTML = marked.parse(reply);

    // Push assistant response to history
    state.history.push({ role: "assistant", content: reply });

  } catch (err) {
    typingBubble.innerHTML = `<span class="text-danger">Network error: ${escapeHtml(err.message)}</span>`;
  }

  scrollToBottom();
}

// Send on button click
document.getElementById("sendBtn").addEventListener("click", sendMessage);

// Send on Enter (Shift+Enter for newline)
document.getElementById("userInput").addEventListener("keydown", e => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    sendMessage();
  }
});

// Auto-grow textarea
document.getElementById("userInput").addEventListener("input", function () {
  this.style.height = "auto";
  this.style.height = Math.min(this.scrollHeight, 120) + "px";
});

// Clear chat
document.getElementById("clearChatBtn").addEventListener("click", () => {
  document.getElementById("chatMessages").innerHTML = "";
  state.history = [];
  renderWelcomeMessage();
});

/** Render the initial welcome message from NutriBot. */
function renderWelcomeMessage() {
  const welcome = `
Hello! I'm **NutriBot**, your personal AI Nutrition Agent powered by IBM watsonx.ai Granite. 🥗

Here's what I can help you with:
- 🍽️ **Meal suggestions** — Indian & global cuisines
- 🧮 **BMI & calorie estimation** — switch to the BMI tab
- 📋 **Personalised diet plans** — weight loss, gain, diabetes, and more
- 💊 **Nutrient guidance** — vitamins, minerals, macros

Ask me anything about nutrition or type a question below!
`.trim();
  appendMessage("bot", welcome);
}

// ── Quick chips ───────────────────────────────────────────────────────────

const QUICK_CHIPS = [
  "High-protein veg breakfast",
  "Foods for weight loss",
  "Diabetic meal ideas",
  "Indian superfoods",
];

function renderQuickChips() {
  const container = document.getElementById("quickChips");
  container.innerHTML = "";
  QUICK_CHIPS.forEach(chip => {
    const btn = document.createElement("button");
    btn.className = "quick-chip";
    btn.textContent = chip;
    btn.addEventListener("click", () => {
      document.getElementById("userInput").value = chip;
      sendMessage();
    });
    container.appendChild(btn);
  });
}

// ── Suggested prompts ─────────────────────────────────────────────────────

const SUGGESTED = [
  "What should I eat to lose 5 kg?",
  "Give me a 7-day vegetarian meal plan",
  "How many calories does dal tadka have?",
  "Best foods for iron deficiency",
  "What is TDEE and how is it calculated?",
  "Healthy Indian snacks under 200 calories",
];

function renderSuggestedPrompts() {
  const container = document.getElementById("suggestedPrompts");
  container.innerHTML = "";
  SUGGESTED.forEach(prompt => {
    const btn = document.createElement("button");
    btn.className = "suggested-btn w-100";
    btn.textContent = prompt;
    btn.addEventListener("click", () => {
      document.getElementById("userInput").value = prompt;
      activateTab("chat");
      sendMessage();
    });
    container.appendChild(btn);
  });
}

// ── BMI Calculator ────────────────────────────────────────────────────────

document.getElementById("bmiForm").addEventListener("submit", async function (e) {
  e.preventDefault();

  const weight   = parseFloat(document.getElementById("weight").value);
  const height   = parseFloat(document.getElementById("height").value);
  const age      = parseInt(document.getElementById("age").value)      || 25;
  const gender   = document.getElementById("gender").value;
  const activity = document.getElementById("activity").value;

  if (!weight || !height) return;

  const btn  = this.querySelector("button[type=submit]");
  const orig = btn.innerHTML;
  setBtnLoading(btn, true, orig);

  try {
    const res  = await fetch("/api/bmi", {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ weight_kg: weight, height_cm: height, age, gender, activity }),
    });
    const data = await res.json();

    if (data.error) { alert(data.error); return; }

    // Store for dashboard
    state.lastBmi = data;

    // Populate results
    document.getElementById("bmiValue").textContent    = data.bmi;
    document.getElementById("bmrValue").textContent    = data.bmr.toLocaleString();
    document.getElementById("calLose").textContent     = data.calories_lose.toLocaleString();
    document.getElementById("calMaintain").textContent = data.tdee.toLocaleString();
    document.getElementById("calGain").textContent     = data.calories_gain.toLocaleString();

    // Category badge
    const cat = document.getElementById("bmiCategory");
    const categoryColors = {
      "Underweight":   "bg-info",
      "Normal weight": "bg-success",
      "Overweight":    "bg-warning text-dark",
      "Obese":         "bg-danger",
    };
    cat.className = `badge ${categoryColors[data.category] || "bg-secondary"} mt-1`;
    cat.textContent = data.category;

    // BMI marker (scale 15–40)
    const pct = Math.min(Math.max((data.bmi - 15) / (40 - 15) * 100, 0), 100);
    document.getElementById("bmiMarker").style.left = `${pct}%`;

    document.getElementById("bmiResults").classList.remove("d-none");

  } catch (err) {
    alert("Error: " + err.message);
  } finally {
    setBtnLoading(btn, false, orig);
  }
});

// ── Meal Planner ──────────────────────────────────────────────────────────

document.getElementById("mealPlanForm").addEventListener("submit", async function (e) {
  e.preventDefault();

  const goal     = document.getElementById("mpGoal").value;
  const dietType = document.getElementById("mpDiet").value;
  const calories = parseInt(document.getElementById("mpCalories").value) || 2000;

  const btn      = this.querySelector("button[type=submit]");
  const origHTML = btn.innerHTML;
  setBtnLoading(btn, true, origHTML);

  document.getElementById("mealPlanLoader").classList.remove("d-none");
  document.getElementById("mealPlanResult").classList.add("d-none");

  try {
    const res  = await fetch("/api/meal-plan", {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ goal, diet_type: dietType, calories }),
    });
    const data = await res.json();

    if (data.error) { alert(data.error); return; }

    const content = document.getElementById("mealPlanContent");
    content.innerHTML = marked.parse(data.plan);
    document.getElementById("mealPlanResult").classList.remove("d-none");

  } catch (err) {
    alert("Error: " + err.message);
  } finally {
    setBtnLoading(btn, false, origHTML);
    document.getElementById("mealPlanLoader").classList.add("d-none");
  }
});

// ── Dashboard ─────────────────────────────────────────────────────────────

const STAT_CARDS = [
  { icon: "🥦", iconBg: "#dcfce7", label: "Recommended Veg Servings / Day", val: "5–9", color: "#22c55e" },
  { icon: "💧", iconBg: "#dbeafe", label: "Water Intake / Day",              val: "8–10 glasses", color: "#3b82f6" },
  { icon: "🏃", iconBg: "#fef9c3", label: "Min. Physical Activity / Week",   val: "150 min",      color: "#eab308" },
  { icon: "😴", iconBg: "#ede9fe", label: "Recommended Sleep / Night",       val: "7–9 hrs",      color: "#8b5cf6" },
  { icon: "🍳", iconBg: "#ffedd5", label: "Meals Per Day",                   val: "3 + 2 snacks", color: "#f97316" },
  { icon: "🧂", iconBg: "#fee2e2", label: "Max. Sodium / Day",               val: "< 2300 mg",    color: "#ef4444" },
];

function renderStatCards() {
  const container = document.getElementById("statCards");
  container.innerHTML = "";
  STAT_CARDS.forEach(c => {
    const col = document.createElement("div");
    col.className = "col-6 col-md-4 col-lg-2";
    col.innerHTML = `
      <div class="stat-card">
        <div class="stat-icon" style="background:${c.iconBg}">${c.icon}</div>
        <div class="stat-body">
          <div class="stat-val" style="color:${c.color}">${c.val}</div>
          <div class="stat-lbl">${c.label}</div>
        </div>
      </div>`;
    container.appendChild(col);
  });
}

// ── Macro donut chart (pure SVG) ──────────────────────────────────────────

const MACROS = [
  { name: "Carbs",   pct: 55, color: "#3b82f6" },
  { name: "Protein", pct: 20, color: "#22c55e" },
  { name: "Fats",    pct: 25, color: "#f59e0b" },
];

function renderMacroChart() {
  const container = document.getElementById("macroChart");
  const r   = 46;
  const cx  = 60;
  const cy  = 60;
  const circ = 2 * Math.PI * r;

  let offset = 0;
  let paths  = "";

  MACROS.forEach(m => {
    const dash = (m.pct / 100) * circ;
    paths += `
      <circle
        cx="${cx}" cy="${cy}" r="${r}"
        fill="none" stroke="${m.color}" stroke-width="14"
        stroke-dasharray="${dash} ${circ - dash}"
        stroke-dashoffset="${-offset}"
      />`;
    offset += dash;
  });

  container.innerHTML = `
    <div class="macro-donut">
      <svg viewBox="0 0 120 120" width="120" height="120">${paths}</svg>
      <div class="macro-donut-label">
        <span>Macro</span><span>Split</span>
      </div>
    </div>`;

  const legend = document.getElementById("macroLegend");
  legend.innerHTML = "";
  MACROS.forEach(m => {
    const col = document.createElement("div");
    col.className = "col-4";
    col.innerHTML = `
      <div class="macro-legend-item">
        <div class="macro-dot" style="background:${m.color}"></div>
        <div>
          <div class="fw-semibold" style="font-size:.82rem">${m.pct}%</div>
          <div style="font-size:.72rem;color:var(--nb-muted)">${m.name}</div>
        </div>
      </div>`;
    legend.appendChild(col);
  });
}

// ── Indian Superfoods ─────────────────────────────────────────────────────

const SUPERFOODS = [
  { emoji: "🌿", name: "Turmeric",      benefit: "Anti-inflammatory" },
  { emoji: "🫐", name: "Amla",           benefit: "Vitamin C powerhouse" },
  { emoji: "🍃", name: "Curry Leaves",   benefit: "Iron & antioxidants" },
  { emoji: "🌱", name: "Moringa",        benefit: "Protein & calcium" },
  { emoji: "🌾", name: "Ragi",           benefit: "Calcium & fibre" },
  { emoji: "🫘", name: "Rajma",          benefit: "Plant protein" },
  { emoji: "🥛", name: "Curd/Yogurt",   benefit: "Probiotics & calcium" },
  { emoji: "🥬", name: "Methi",         benefit: "Blood sugar control" },
  { emoji: "🫛", name: "Chana Dal",     benefit: "Low GI protein" },
  { emoji: "🌰", name: "Flaxseeds",     benefit: "Omega-3 fatty acids" },
];

function renderSuperfoods() {
  const container = document.getElementById("superfoodsList");
  container.innerHTML = "";
  SUPERFOODS.forEach(sf => {
    const col = document.createElement("div");
    col.className = "col-6";
    col.innerHTML = `
      <div class="superfood-card">
        <span style="font-size:1.2rem">${sf.emoji}</span>
        <div>
          <div class="fw-semibold" style="font-size:.82rem">${sf.name}</div>
          <div style="font-size:.72rem;color:var(--nb-muted)">${sf.benefit}</div>
        </div>
      </div>`;
    container.appendChild(col);
  });
}

// ── Daily Habits ──────────────────────────────────────────────────────────

const HABITS = [
  { icon: "💧", text: "Drink 8–10 glasses of water daily",          color: "#3b82f6" },
  { icon: "🌅", text: "Eat breakfast within 1 hour of waking",       color: "#f59e0b" },
  { icon: "🚶", text: "Walk at least 8,000 steps per day",           color: "#22c55e" },
  { icon: "🥗", text: "Fill half your plate with vegetables",        color: "#16a34a" },
  { icon: "🚫", text: "Limit processed foods and sugary drinks",      color: "#ef4444" },
  { icon: "😴", text: "Get 7–9 hours of quality sleep",              color: "#8b5cf6" },
  { icon: "🍽️", text: "Eat slowly and mindfully; chew thoroughly",   color: "#f97316" },
  { icon: "🧘", text: "Manage stress — cortisol affects hunger",     color: "#14b8a6" },
];

function renderHabits() {
  const container = document.getElementById("habitsList");
  container.innerHTML = "";
  HABITS.forEach(h => {
    const col = document.createElement("div");
    col.className = "col-sm-6 col-lg-3";
    col.innerHTML = `
      <div class="habit-item">
        <span style="font-size:1.3rem">${h.icon}</span>
        <span>${h.text}</span>
      </div>`;
    container.appendChild(col);
  });
}

// ── Initialise ────────────────────────────────────────────────────────────

function init() {
  renderWelcomeMessage();
  renderQuickChips();
  renderSuggestedPrompts();
  renderStatCards();
  renderMacroChart();
  renderSuperfoods();
  renderHabits();
  activateTab("chat");
}

document.addEventListener("DOMContentLoaded", init);
