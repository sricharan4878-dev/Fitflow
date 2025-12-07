// ---------- STATE ----------
let user = {
  nickname: "",
  totalMinutes: 60,
  weight: 0,
  height: 0,
  goal: "loss",
  dietType: "veg",
  mood: "normal",
};

let selectedBlocks = [];
let currentIndex = 0;
let timerId = null;
let remainingSeconds = 0;

const WORKOUT_BLOCKS = [
  {
    id: "warmup",
    name: "Warm-up & mobility",
    minutes: 10,
    desc: "Treadmill / walk + dynamic stretches.",
  },
  {
    id: "strength",
    name: "Strength / compounds",
    minutes: 20,
    desc: "Squats, bench/push-ups, rows or deadlifts.",
  },
  {
    id: "dumbbell",
    name: "Dumbbell work",
    minutes: 20,
    desc: "Press, rows, curls, shoulder work.",
  },
  {
    id: "cardio",
    name: "Cardio / HIIT",
    minutes: 15,
    desc: "Intervals 30s fast / 30s easy.",
  },
  {
    id: "core",
    name: "Core & abs",
    minutes: 10,
    desc: "Planks, leg raises, Russian twists.",
  },
  {
    id: "stretch",
    name: "Cool-down & stretch",
    minutes: 10,
    desc: "Static stretches for all major muscles.",
  },
];

// ---------- SCREEN HELPERS ----------
const screens = {
  splash: document.getElementById("screen-splash"),
  chat: document.getElementById("screen-chat"),
  profile: document.getElementById("screen-profile"),
  summary: document.getElementById("screen-summary"),
  workouts: document.getElementById("screen-workouts"),
  timer: document.getElementById("screen-timer"),
};
const stepNav = document.getElementById("step-nav");
const stepDots = [...document.querySelectorAll(".step-dot")];

function setActiveScreen(name) {
  Object.entries(screens).forEach(([key, el]) => {
    el.classList.toggle("active", key === name);
  });

  const stepMap = { profile: "profile", summary: "summary", workouts: "workouts", timer: "timer" };
  if (stepMap[name]) {
    stepNav.classList.remove("hidden");
    stepDots.forEach((d) =>
      d.classList.toggle("active", d.dataset.step === stepMap[name])
    );
  }
}

// ---------- SPLASH → CHAT ----------
document.getElementById("btn-begin").addEventListener("click", () => {
  setActiveScreen("chat");
});

// ---------- CHAT → PROFILE ----------
document.getElementById("btn-chat-next").addEventListener("click", () => {
  setActiveScreen("profile");
});

// ---------- MOOD CHIPS ----------
function setupChipGroup(containerId, key) {
  const container = document.getElementById(containerId);
  container.addEventListener("click", (e) => {
    const chip = e.target.closest(".chip");
    if (!chip) return;
    container.querySelectorAll(".chip").forEach((c) => c.classList.remove("selected"));
    chip.classList.add("selected");
    user[key] = chip.dataset[key] || chip.dataset.mood;
  });
}
setupChipGroup("mood-chips", "mood");

// ---------- PROFILE FORM ----------
const profileForm = document.getElementById("profile-form");

profileForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const nickname = document.getElementById("nickname").value.trim();
  const totalMinutes = Number(document.getElementById("totalMinutes").value);
  const weight = Number(document.getElementById("weight").value);
  const height = Number(document.getElementById("height").value);

  if (!nickname || !totalMinutes || !weight || !height) {
    alert("Please fill all required fields.");
    return;
  }
  if (totalMinutes < 20 || totalMinutes > 180) {
    alert("Gym time must be between 20 and 180 minutes.");
    return;
  }

  user.nickname = nickname;
  user.totalMinutes = totalMinutes;
  user.weight = weight;
  user.height = height;
  user.goal = document.getElementById("goal").value;
  user.dietType = document.getElementById("dietType").value;

  localStorage.setItem("fitmintProfile", JSON.stringify(user));

  fillSummary();
  setActiveScreen("summary");
});

// ---------- SUMMARY CALC ----------
const summaryLine = document.getElementById("summary-line");
const bmiTags = document.getElementById("bmi-tags");
const bmiValueElem = document.getElementById("bmi-value");
const bmiTextElem = document.getElementById("bmi-text");

const proteinTags = document.getElementById("protein-tags");
const proteinRangeElem = document.getElementById("protein-range");
const proteinTextElem = document.getElementById("protein-text");

const calTags = document.getElementById("cal-tags");
const calTargetElem = document.getElementById("calorie-target");
const calTextElem = document.getElementById("calorie-text");

const dietTags = document.getElementById("diet-tags");
const dietListElem = document.getElementById("diet-list");

function fillSummary() {
  const { nickname, weight, height, goal, totalMinutes, dietType } = user;
  summaryLine.textContent = `${nickname}, here’s your starting point for today.`;

  // BMI
  const hM = height / 100;
  const bmi = weight / (hM * hM);
  const bmiNum = bmi ? bmi.toFixed(1) : "-";
  let label = "–";
  let klass = "tag";

  if (bmi < 18.5) {
    label = "Underweight";
    klass += " warn";
  } else if (bmi < 25) {
    label = "Healthy range";
    klass += " good";
  } else if (bmi < 30) {
    label = "Overweight";
    klass += " warn";
  } else {
    label = "Obese range";
    klass += " alert";
  }

  bmiTags.innerHTML = `<span class="${klass}">${label}</span><span class="tag">Goal: ${goal}</span>`;
  bmiValueElem.textContent = `BMI: ${bmiNum}`;
  bmiTextElem.textContent =
    bmi < 18.5
      ? "Try to gain slowly with more calories and solid strength training."
      : bmi < 25
      ? "Nice range. Keep your food quality high and move regularly."
      : "Aim for slow, consistent fat loss with movement and higher protein intake.";

  // Protein
  let low, high;
  if (goal === "gain" || goal === "loss") {
    low = 1.6 * weight;
    high = goal === "gain" ? 2.2 * weight : 2.0 * weight;
  } else {
    low = 1.2 * weight;
    high = 1.6 * weight;
  }
  const pLow = Math.round(low);
  const pHigh = Math.round(high);
  proteinRangeElem.textContent = `${pLow} – ${pHigh} g/day`;
  proteinTags.innerHTML = `<span class="tag">High protein focus</span>`;
  proteinTextElem.textContent =
    goal === "gain"
      ? "Eat in a small surplus and hit your protein in every meal."
      : goal === "loss"
      ? "Higher protein keeps you full and protects muscle during fat loss."
      : "Enough protein helps recovery and keeps you satisfied.";

  // Calories
  let factor = 5;
  if (goal === "gain") factor = 4;
  if (goal === "loss") factor = 6;
  const kcal = Math.round(factor * weight * (totalMinutes / 60));
  calTargetElem.textContent = `${kcal} kcal (approx)`;
  calTags.innerHTML = `<span class="tag">${totalMinutes} min session</span>`;
  calTextElem.textContent =
    goal === "loss"
      ? "Try to burn close to this from your workout + daily steps."
      : goal === "gain"
      ? "You don’t need huge calorie burn; focus on lifting and recovering well."
      : "Regular movement in this range keeps your heart, weight and energy in check.";

  // Diet tips
  const dietLabel =
    dietType === "veg" ? "Vegetarian" : dietType === "nonveg" ? "Non-veg" : "Mixed";
  dietTags.innerHTML = `<span class="tag">${dietLabel}</span><span class="tag">Goal: ${goal}</span>`;

  let tips = [];
  if (goal === "gain") {
    tips = [
      "3 main meals + 2 snacks. Don’t skip breakfast.",
      "Each meal: protein (paneer/soya/eggs/chicken/fish) + carbs (rice/roti/oats).",
      "Snacks: curd + fruits, roasted chana, nuts, peanut chikki.",
      "Use milk + banana + peanuts shake if eating enough is hard.",
    ];
  } else if (goal === "loss") {
    tips = [
      "3 medium meals + 1–2 light snacks. Avoid heavy late-night dinner.",
      "Half plate veggies/salad, 1/4 plate protein, 1/4 carbs.",
      "Focus on dal, sprouts, paneer, eggs, grilled chicken/fish as main protein.",
      "Cut down sugary drinks and frequent deep-fried snacks.",
    ];
  } else {
    tips = [
      "Balanced 3 meals + 1–2 light snacks with veggies, protein and carbs.",
      "Include 1–2 fruits daily and 6–8 glasses of water.",
      "Enjoy junk in small portions, once or twice a week.",
    ];
  }
  dietListElem.innerHTML = tips.map((t) => `<li>${t}</li>`).join("");
}

// ---------- SUMMARY NAV ----------
document.getElementById("btn-summary-back").addEventListener("click", () => {
  setActiveScreen("profile");
});

document.getElementById("btn-summary-next").addEventListener("click", () => {
  buildWorkoutBlocks();
  updateSelectedTime();
  const line = document.getElementById("workout-line");
  line.textContent = `${user.nickname}, you planned ${user.totalMinutes} minutes. Choose what you want to do today.`;
  setActiveScreen("workouts");
});

// ---------- WORKOUT SELECTION ----------
const workoutList = document.getElementById("workout-list");
const totalSelectedMinElem = document.getElementById("total-selected-min");
const timeCommentElem = document.getElementById("time-comment");

function buildWorkoutBlocks() {
  workoutList.innerHTML = "";
  WORKOUT_BLOCKS.forEach((b) => {
    const card = document.createElement("div");
    card.className = "workout-card";
    card.innerHTML = `
      <div class="workout-header">
        <input type="checkbox" data-id="${b.id}">
        <span class="workout-name">${b.name}</span>
      </div>
      <p class="workout-desc">${b.desc}</p>
      <div class="workout-mins">
        <span>Minutes:</span>
        <input type="number" min="5" max="120" value="${b.minutes}" data-minutes-for="${b.id}">
      </div>
    `;
    workoutList.appendChild(card);
  });
}

function updateSelectedTime() {
  let sum = 0;
  WORKOUT_BLOCKS.forEach((b) => {
    const cb = workoutList.querySelector(`input[type="checkbox"][data-id="${b.id}"]`);
    const mi = workoutList.querySelector(`input[data-minutes-for="${b.id}"]`);
    if (cb && cb.checked) {
      sum += Number(mi.value || b.minutes);
    }
  });
  totalSelectedMinElem.textContent = sum;
  const diff = sum - user.totalMinutes;

  if (sum === 0) {
    timeCommentElem.textContent = " – choose at least one block.";
    timeCommentElem.className = "";
  } else if (Math.abs(diff) <= 5) {
    timeCommentElem.innerHTML = " – <span class='ok'>matches your time perfectly</span>";
  } else if (diff > 5) {
    timeCommentElem.innerHTML = ` – <span class='over'>~${diff} mins more than planned</span>`;
  } else {
    timeCommentElem.innerHTML = ` – <span class='under'>~${-diff} mins shorter than planned</span>`;
  }
}

workoutList.addEventListener("change", updateSelectedTime);
workoutList.addEventListener("input", updateSelectedTime);

document.getElementById("btn-workouts-back").addEventListener("click", () => {
  setActiveScreen("summary");
});

document.getElementById("btn-workouts-next").addEventListener("click", () => {
  selectedBlocks = [];
  WORKOUT_BLOCKS.forEach((b) => {
    const cb = workoutList.querySelector(`input[type="checkbox"][data-id="${b.id}"]`);
    const mi = workoutList.querySelector(`input[data-minutes-for="${b.id}"]`);
    if (cb && cb.checked) {
      selectedBlocks.push({
        id: b.id,
        name: b.name,
        minutes: Math.max(5, Number(mi.value || b.minutes)),
      });
    }
  });

  if (selectedBlocks.length === 0) {
    alert("Pick at least one block for today.");
    return;
  }

  setupTimerScreen();
  setActiveScreen("timer");
});

// ---------- TIMER ----------
const planLine = document.getElementById("plan-line");
const taskTitle = document.getElementById("task-title");
const taskList = document.getElementById("task-list");
const timerLabel = document.getElementById("timer-label");
const statusLine = document.getElementById("status-line");
const reminderLine = document.getElementById("reminder-line");
const btnStartTask = document.getElementById("btn-start-task");

const streakMain = document.getElementById("streak-main");
const streakNote = document.getElementById("streak-note");

function refreshStreak() {
  const days = Number(localStorage.getItem("fitmintDays") || 0);
  streakMain.textContent = days === 1 ? "1 day completed" : `${days} days completed`;
  streakNote.textContent =
    days === 0
      ? "Finish all blocks once and we’ll call it Day 1."
      : "Even a short session keeps your streak alive.";
}
refreshStreak();

function setupTimerScreen() {
  taskList.innerHTML = "";
  selectedBlocks.forEach((b, i) => {
    const li = document.createElement("li");
    li.textContent = `${b.name} – ${b.minutes} mins`;
    li.dataset.index = i;
    taskList.appendChild(li);
  });

  const total = selectedBlocks.reduce((s, b) => s + b.minutes, 0);
  planLine.textContent = `${user.nickname}, you chose ${selectedBlocks.length} blocks (~${total} mins). We’ll go one by one.`;

  currentIndex = 0;
  if (timerId) {
    clearInterval(timerId);
    timerId = null;
  }
  timerLabel.textContent = "Timer: 00:00";
  statusLine.textContent = "When you’re ready, tap Start.";
  statusLine.className = "status status-info";
  reminderLine.textContent = "";
  btnStartTask.textContent = "Start first block";
  updateTaskHighlight();
}

function updateTaskHighlight() {
  if (currentIndex >= selectedBlocks.length) {
    taskTitle.textContent = "All blocks done for today 🎉";
  } else {
    const block = selectedBlocks[currentIndex];
    taskTitle.textContent = `Current: ${block.name} (${block.minutes} mins)`;
  }
  [...taskList.children].forEach((li, i) => {
    li.classList.toggle("done", i < currentIndex);
    li.style.opacity = i < currentIndex ? 0.5 : 1;
  });
}

function formatTime(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
}

function startCurrentBlock() {
  if (currentIndex >= selectedBlocks.length) {
    statusLine.textContent = "You’ve already finished everything. Great job!";
    statusLine.className = "status status-good";
    return;
  }

  const block = selectedBlocks[currentIndex];
  remainingSeconds = block.minutes * 60;
  if (timerId) clearInterval(timerId);

  timerId = setInterval(() => {
    timerLabel.textContent = `Timer: ${formatTime(remainingSeconds)}`;
    remainingSeconds--;
    if (remainingSeconds < 0) {
      clearInterval(timerId);
      timerId = null;
      timerLabel.textContent = "Time’s up!";
      currentIndex++;
      updateTaskHighlight();

      if (currentIndex < selectedBlocks.length) {
        const next = selectedBlocks[currentIndex];
        statusLine.textContent = `✅ Block finished. Next: ${next.name}. Tap Start when you’re ready.`;
        statusLine.className = "status status-good";
        reminderLine.textContent = "Sip water, breathe 30–60 sec, then go again.";
        btnStartTask.textContent = "Start next block";
      } else {
        statusLine.textContent = `🎉 All blocks done! Amazing work today, ${user.nickname}.`;
        statusLine.className = "status status-good";
        reminderLine.textContent = "Cool-down, stretch, and grab some protein.";
        btnStartTask.textContent = "All done";

        const old = Number(localStorage.getItem("fitmintDays") || 0);
        localStorage.setItem("fitmintDays", old + 1);
        refreshStreak();
      }
    }
  }, 1000);

  statusLine.textContent = "Timer running. Focus only on this block.";
  statusLine.className = "status status-info";
}

btnStartTask.addEventListener("click", startCurrentBlock);

document.getElementById("btn-timer-back").addEventListener("click", () => {
  if (timerId && !confirm("Timer is running. Stop and edit workouts?")) return;
  if (timerId) {
    clearInterval(timerId);
    timerId = null;
  }
  timerLabel.textContent = "Timer: 00:00";
  setActiveScreen("workouts");
});

// ---------- LOAD SAVED PROFILE (optional) ----------
const savedProfile = localStorage.getItem("fitmintProfile");
if (savedProfile) {
  try {
    const p = JSON.parse(savedProfile);
    user = { ...user, ...p };
    if (p.nickname) document.getElementById("nickname").value = p.nickname;
    if (p.totalMinutes) document.getElementById("totalMinutes").value = p.totalMinutes;
    if (p.weight) document.getElementById("weight").value = p.weight;
    if (p.height) document.getElementById("height").value = p.height;
    if (p.goal) document.getElementById("goal").value = p.goal;
    if (p.dietType) document.getElementById("dietType").value = p.dietType;
  } catch {}
}
