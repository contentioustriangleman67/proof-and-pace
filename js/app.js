/* =====================================================================
   app.js — wires everything together
   ---------------------------------------------------------------------
   Read this file top to bottom:
     1. helpers + state
     2. answer checking (a tiny, safe math parser — no eval!)
     3. rendering (KaTeX, problem card, approaches, scoreboard)
     4. the timer session (start / stop / reset / time's up)
     5. event listeners (form submit, clicks, keyboard)
     6. Progress view and the "JS Under the Hood" drawer
   ===================================================================== */
"use strict";

/* ---------------------------- 1. HELPERS ---------------------------- */

// document.querySelector returns the FIRST element that matches a CSS
// selector (or null). These two shortcuts save a lot of typing.
const $ = function (selector) { return document.querySelector(selector); };
const $$ = function (selector) { return Array.from(document.querySelectorAll(selector)); };

const STORAGE_KEY = "proofpace.stats.v1";

const els = {
  answerForm: $("#answer-form"),
  answerInput: $("#answer-input"),
  checkBtn: $("#check-btn"),
  feedback: $("#feedback"),
  problemCard: $("#problem-card"),
  problemNumber: $("#problem-number"),
  badges: $("#badges"),
  topic: $("#problem-topic"),
  prompt: $("#problem-prompt"),
  problemBox: $("#problem-box"),
  escapeSource: $("#escape-source"),
  escapeReceived: $("#escape-received"),
  compareBtn: $("#compare-btn"),
  nextBtn: $("#next-btn"),
  approaches: $("#approaches"),
  approachGrid: $("#approach-grid"),
  whyOptimal: $("#why-optimal"),
  poolCount: $("#pool-count"),
  modeNote: $("#mode-note"),
  timerPanel: $("#timer-panel"),
  timerDisplay: $("#timer-display"),
  timerStatus: $("#timer-status"),
  durationSelect: $("#duration-select"),
  summary: $("#summary")
};

// Everything that changes while the app runs lives in ONE object.
const state = {
  view: "practice",
  mode: "classroom",          // "classroom" | "competition"
  track: "all",               // "all" or a key of TRACKS
  level: "all",               // the Honors toggle: "all" | "standard" | "honors"
  pool: [],                   // problems that match the filters
  index: 0,                   // position in the pool
  current: null,              // the problem on screen
  attempts: 0,                // tries on the current problem
  solved: false,
  shownAt: 0,                 // when the problem appeared (for speed bonus)
  locked: false,              // true = answer input disabled
  reviewing: false,           // true = pool is "missed problems"
  duration: 300,              // competition length in seconds
  sessionStarted: false,
  sessionOver: false,
  advanceTimeout: null,       // setTimeout ID for auto-advancing
  hoodFeature: "katex",
  session: null
};

let stats = loadStats();

function newSession() {
  return { score: 0, correct: 0, attempted: 0, streak: 0, bestStreak: 0, missed: [] };
}
state.session = newSession();

/* --------------------------- localStorage --------------------------- */

function emptyStats() {
  const tracks = {};
  Object.keys(TRACKS).forEach(function (key) { tracks[key] = { attempted: 0, correct: 0 }; });
  return {
    tracks: tracks,
    levels: { standard: { attempted: 0, correct: 0 }, honors: { attempted: 0, correct: 0 } },
    highScores: {},      // keyed by session length in seconds
    bestStreak: 0,
    history: []          // newest first, max 40
  };
}

function loadStats() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && saved.tracks) {
      return Object.assign(emptyStats(), saved);
    }
  } catch (error) {
    // Private browsing or blocked storage: just start fresh.
  }
  return emptyStats();
}

function saveStats() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stats));
  } catch (error) {
    // Storage full or blocked: the app still works, it just will not remember.
  }
}

/* ------------------------ 2. ANSWER CHECKING ------------------------ */

// Make typed answers comparable: lower case, no spaces, unicode -> ASCII.
function normalizeAnswer(text) {
  return String(text)
    .toLowerCase()
    .replace(/\s+/g, "")
    .replace(/π/g, "pi")
    .replace(/√/g, "sqrt")
    .replace(/[−–]/g, "-")
    .replace(/×/g, "*")
    .replace(/÷/g, "/")
    .replace(/^[a-z]=/, "");     // "x=14" -> "14"
}

// Split "5sqrt(3)/2" into ["5", "sqrt", "(", "3", ")", "/", "2"].
// Returns null if it finds a character it does not understand.
function tokenize(text) {
  const pattern = /(\d+\.?\d*|\.\d+|sqrt|pi|[+\-*/^()])/y;
  const tokens = [];
  let position = 0;
  while (position < text.length) {
    pattern.lastIndex = position;
    const match = pattern.exec(text);
    if (!match) return null;
    tokens.push(match[1]);
    position = pattern.lastIndex;
  }
  return tokens;
}

// A small recursive-descent parser. It understands + - * / ^ ( ),
// sqrt, pi and implicit multiplication like 5sqrt(3) or 6pi.
// Using a parser instead of eval() means typed text can never run code.
function evaluateExpression(text) {
  const tokens = tokenize(text);
  if (!tokens || tokens.length === 0) return NaN;
  let i = 0;

  function peek() { return tokens[i]; }
  function next() { return tokens[i++]; }
  function startsValue(token) {
    return token !== undefined && (/^[\d.]/.test(token) || token === "pi" || token === "sqrt" || token === "(");
  }

  function expression() {
    let value = term();
    while (peek() === "+" || peek() === "-") {
      const op = next();
      const right = term();
      value = op === "+" ? value + right : value - right;
    }
    return value;
  }
  function term() {
    let value = unary();
    while (true) {
      const token = peek();
      if (token === "*" || token === "/") {
        next();
        const right = unary();
        value = token === "*" ? value * right : value / right;
      } else if (startsValue(token)) {
        value = value * power();          // implicit: 6pi, 5sqrt(3)
      } else {
        return value;
      }
    }
  }
  function unary() {
    if (peek() === "-") { next(); return -unary(); }
    if (peek() === "+") { next(); return unary(); }
    return power();
  }
  function power() {
    const base = primary();
    if (peek() === "^") { next(); return Math.pow(base, unary()); }
    return base;
  }
  function primary() {
    const token = next();
    if (token === undefined) throw new Error("unexpected end");
    if (/^[\d.]/.test(token)) return parseFloat(token);
    if (token === "pi") return Math.PI;
    if (token === "sqrt") return Math.sqrt(power());
    if (token === "(") {
      const value = expression();
      if (next() !== ")") throw new Error("missing )");
      return value;
    }
    throw new Error("unexpected " + token);
  }

  try {
    const result = expression();
    return i === tokens.length ? result : NaN;
  } catch (error) {
    return NaN;
  }
}

function checkAnswer(rawAnswer, problem) {
  const typed = normalizeAnswer(rawAnswer);
  const accepted = [problem.answer].concat(problem.aliases || []).map(normalizeAnswer);
  if (accepted.indexOf(typed) !== -1) return true;

  if (typeof problem.value === "number") {
    const number = evaluateExpression(typed);
    const tolerance = problem.tolerance || 0.000001;
    return Number.isFinite(number) && Math.abs(number - problem.value) <= tolerance;
  }
  return false;
}

/* --------------------------- 3. RENDERING --------------------------- */

// Draw one LaTeX string into one element with katex.render().
// The string arrives with SINGLE backslashes because problems.js
// typed them doubled ("\\frac" in source -> \frac in memory).
function renderMath(latex, element, displayMode) {
  if (window.katex) {
    katex.render(latex, element, {
      displayMode: displayMode !== false,   // big centered math by default
      throwOnError: false                    // show bad LaTeX in red instead of crashing
    });
  } else {
    element.textContent = latex;             // CDN blocked? show the raw LaTeX
    element.classList.add("katex-missing");
  }
}

// Text with $inline math$ inside it. Each $...$ piece gets its own
// katex.render() call; the rest becomes plain text nodes (safe).
function renderRichText(text, element) {
  element.textContent = "";
  const parts = text.replace(/\\\$/g, "\u0000").split("$");
  parts.forEach(function (part, index) {
    const restored = part.replace(/\u0000/g, "$");
    if (index % 2 === 1) {
      const span = document.createElement("span");
      renderMath(restored, span, false);
      element.appendChild(span);
    } else {
      element.appendChild(document.createTextNode(restored));
    }
  });
}

function escapeHTML(text) {
  return String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function trackBadge(track) {
  return '<span class="badge badge-' + track + '">' + TRACKS[track].label + "</span>";
}

function difficultyBadge(level) {
  const names = ["", "Warm-up", "Standard", "Challenge"];
  const pips = "●".repeat(level) + "○".repeat(3 - level);
  return '<span class="badge badge-diff" title="Difficulty"><span aria-hidden="true">' + pips + "</span> " + names[level] + "</span>";
}

function buildPool() {
  state.reviewing = false;
  let pool = PROBLEMS.filter(function (problem) {
    const trackMatches = state.track === "all" || problem.track === state.track;
    // Competition problems are contest level, so they appear at every level.
    const levelMatches = state.level === "all" || problem.track === "comp" ||
      (state.level === "honors") === problem.isHonors;
    return trackMatches && levelMatches;
  });
  if (state.mode === "competition") pool = shuffle(pool);
  state.pool = pool;
  state.index = 0;
  updatePoolCount();
}

function updatePoolCount() {
  if (state.reviewing) {
    els.poolCount.textContent = "Reviewing " + state.pool.length + " missed problem" + (state.pool.length === 1 ? "" : "s") + ".";
    return;
  }
  const honors = state.pool.filter(function (p) { return p.isHonors; }).length;
  els.poolCount.textContent = state.pool.length + " problems in this set" + (honors ? " · " + honors + " Honors" : "");
}

// Fisher–Yates shuffle on a copy of the array.
function shuffle(list) {
  const copy = list.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const temp = copy[i]; copy[i] = copy[j]; copy[j] = temp;
  }
  return copy;
}

function showProblem() {
  const problem = state.pool[state.index];
  state.current = problem || null;
  state.attempts = 0;
  state.solved = false;
  state.shownAt = Date.now();
  els.answerInput.value = "";
  els.answerForm.classList.remove("is-correct", "is-wrong");
  if (!state.locked) hideFeedback();      // keep the "Locked" banner if locked
  closeApproaches();

  if (!problem) {
    els.problemNumber.textContent = "No problems";
    els.badges.innerHTML = "";
    els.topic.textContent = "";
    els.prompt.textContent = "No problems match these filters. Try another track or level.";
    els.problemBox.textContent = "";
    return;
  }

  els.problemNumber.innerHTML = "No. " + (state.index + 1) + ' <span>of ' + state.pool.length + "</span>";
  els.badges.innerHTML = trackBadge(problem.track) +
    (problem.isHonors ? '<span class="badge badge-honors">Honors</span>' : "") +
    difficultyBadge(problem.difficulty);
  els.topic.textContent = problem.topic;
  renderRichText(problem.prompt, els.prompt);
  renderMath(problem.latex, els.problemBox);

  // The escaping note shows the same string two ways:
  // JSON.stringify gives the source-code spelling (doubled backslashes),
  // the plain string is what KaTeX actually receives.
  els.escapeSource.textContent = JSON.stringify(problem.latex);
  els.escapeReceived.textContent = problem.latex;

  renderApproaches(problem);
  if (!state.locked) setHoodFeature("katex");
}

function nextProblem() {
  clearTimeout(state.advanceTimeout);
  if (state.pool.length === 0) return;
  state.index = state.index + 1;
  if (state.index >= state.pool.length) {
    state.index = 0;
    if (state.mode === "competition") state.pool = shuffle(state.pool);
  }
  showProblem();
  if (!state.locked) els.answerInput.focus();
}

/* Feedback banner: "correct" | "wrong" | "locked" | "info" */
function showFeedback(kind, html) {
  els.feedback.className = "feedback feedback-" + kind;
  els.feedback.innerHTML = html;
  els.feedback.hidden = false;
}
function hideFeedback() {
  els.feedback.hidden = true;
  els.feedback.innerHTML = "";
}

/* ---------- Multi-Approach Strategy Coach ---------- */

// "≈ 3 min" -> 180, "≈ 25 s" -> 25
function parseSeconds(label) {
  const number = parseFloat(String(label).replace(/[^\d.]/g, "")) || 0;
  return /min/.test(label) ? number * 60 : number;
}
function formatDuration(seconds) {
  if (seconds >= 60) {
    const minutes = Math.floor(seconds / 60);
    const rest = Math.round(seconds % 60);
    return minutes + " min" + (rest ? " " + rest + " s" : "");
  }
  return Math.round(seconds) + " s";
}

function renderApproaches(problem) {
  const approaches = problem.approaches || [];
  const slowest = Math.max.apply(null, approaches.map(function (a) { return parseSeconds(a.time); }).concat([1]));
  els.approachGrid.innerHTML = "";

  approaches.forEach(function (approach, index) {
    const card = document.createElement("article");
    card.className = "approach" + (approach.isOptimal ? " is-optimal" : "");
    const seconds = parseSeconds(approach.time);
    card.innerHTML =
      (approach.isOptimal ? '<p class="optimal-badge">★ Most Optimal Strategy</p>' : "") +
      '<header class="approach-head">' +
        '<span class="approach-letter">' + String.fromCharCode(65 + index) + "</span>" +
        '<h3 class="approach-name"></h3>' +
      "</header>" +
      '<div class="approach-time"><span class="time-label">' + escapeHTML(approach.time) + '</span>' +
        '<span class="time-bar"><span style="width:' + Math.max(6, Math.round(seconds / slowest * 100)) + '%"></span></span></div>' +
      '<ol class="approach-steps"></ol>';
    renderRichText(approach.name, card.querySelector(".approach-name"));
    const list = card.querySelector(".approach-steps");
    approach.steps.forEach(function (step) {
      const item = document.createElement("li");
      renderRichText(step, item);
      list.appendChild(item);
    });
    els.approachGrid.appendChild(card);
  });

  const best = approaches.filter(function (a) { return a.isOptimal; })[0];
  els.whyOptimal.innerHTML = "";
  if (!best) return;
  const others = approaches.filter(function (a) { return !a.isOptimal; });
  const slowOne = others.sort(function (a, b) { return parseSeconds(b.time) - parseSeconds(a.time); })[0];
  const saved = slowOne ? parseSeconds(slowOne.time) - parseSeconds(best.time) : 0;

  els.whyOptimal.innerHTML =
    '<p class="why-label">Why it wins</p>' +
    '<p class="why-text"></p>' +
    '<ul class="why-metrics">' +
      '<li><strong>' + (saved > 0 ? "≈ " + formatDuration(saved) : "—") + '</strong><span>saved vs. slowest method</span></li>' +
      '<li><strong>' + best.steps.length + '</strong><span>steps (vs. up to ' + Math.max.apply(null, others.map(function (a) { return a.steps.length; }).concat([best.steps.length])) + ')</span></li>' +
      '<li><strong>' + approaches.length + '</strong><span>valid methods compared</span></li>' +
    "</ul>";
  renderRichText(best.whyOptimal, els.whyOptimal.querySelector(".why-text"));
}

function toggleApproaches() {
  if (state.mode === "competition" && !state.sessionOver) {
    showFeedback("info", "Strategy breakdowns unlock when the session ends. No peeking mid-contest!");
    return;
  }
  const opening = els.approaches.hidden;
  els.approaches.hidden = !opening;
  els.compareBtn.setAttribute("aria-expanded", String(opening));
  els.compareBtn.textContent = opening ? "Hide Approaches" : "Compare Approaches";
  if (opening) els.approaches.scrollIntoView({ behavior: "smooth", block: "start" });
}
function closeApproaches() {
  els.approaches.hidden = true;
  els.compareBtn.setAttribute("aria-expanded", "false");
  els.compareBtn.textContent = "Compare Approaches";
}

/* ---------- Scoreboard (updates after every submission) ---------- */

function setStat(id, value) {
  const element = document.getElementById(id);
  if (element.textContent === String(value)) return;
  element.textContent = value;
  element.classList.remove("bump");
  void element.offsetWidth;            // restart the CSS animation
  element.classList.add("bump");
}

function updateScoreboard() {
  const s = state.session;
  const accuracy = s.attempted ? Math.round(s.correct / s.attempted * 100) : null;
  setStat("stat-score", s.score);
  setStat("stat-streak", s.streak);
  setStat("stat-accuracy", accuracy === null ? "—" : accuracy + "%");
  setStat("stat-solved", s.correct + " / " + s.attempted);
  $("#accuracy-fill").style.width = (accuracy || 0) + "%";
  $("#stat-best-streak").textContent = Math.max(stats.bestStreak, s.bestStreak);
  $("#stat-high").textContent = stats.highScores[state.duration] || 0;
}

function recordAttempt(problem, correct, firstTry) {
  const s = state.session;
  const levelKey = problem.isHonors ? "honors" : "standard";

  if (firstTry) {
    s.attempted += 1;
    stats.tracks[problem.track].attempted += 1;
    if (problem.track !== "comp") stats.levels[levelKey].attempted += 1;
    if (correct) {
      s.correct += 1;
      stats.tracks[problem.track].correct += 1;
      if (problem.track !== "comp") stats.levels[levelKey].correct += 1;
    } else if (state.mode === "competition") {
      s.missed.push(problem);
    }
    stats.history.unshift({ id: problem.id, correct: correct, mode: state.mode, at: Date.now() });
    stats.history = stats.history.slice(0, 40);
  }

  if (correct) {
    s.streak += 1;
    s.bestStreak = Math.max(s.bestStreak, s.streak);
    stats.bestStreak = Math.max(stats.bestStreak, s.streak);
    let points = firstTry ? 10 : 5;
    if (state.mode === "competition") {
      const secondsTaken = (Date.now() - state.shownAt) / 1000;
      points = 10 + Math.max(0, 5 - Math.floor(secondsTaken / 12)); // speed bonus up to +5
    }
    s.score += points;
    return points;
  }
  s.streak = 0;
  return 0;
}

/* --------------------- 4. LOCKING + TIMER SESSION -------------------- */

function lockInput(message) {
  state.locked = true;
  // A disabled input that still has focus would swallow keyboard shortcuts.
  if (document.activeElement === els.answerInput) els.answerInput.blur();
  els.answerInput.disabled = true;
  els.checkBtn.disabled = true;
  els.answerForm.classList.add("is-locked");
  showFeedback("locked", '<span class="lock-icon" aria-hidden="true"></span>' + message);
}

function unlockInput() {
  state.locked = false;
  els.answerInput.disabled = false;
  els.checkBtn.disabled = false;
  els.answerForm.classList.remove("is-locked");
  hideFeedback();
}

function setTimerStatus(text, kind) {
  els.timerStatus.textContent = text;
  els.timerPanel.dataset.status = kind || "";
}

// Called by Timer once per second.
Timer.onTick(function (secondsLeft) {
  els.timerDisplay.textContent = Timer.format(secondsLeft);
  els.timerPanel.classList.toggle("is-urgent", state.sessionStarted && secondsLeft > 0 && secondsLeft <= 30);
});

// Called by Timer when it reaches 0:00.
Timer.onExpire(endSession);

function beginSession() {
  clearTimeout(state.advanceTimeout);
  state.session = newSession();
  state.sessionStarted = true;
  state.sessionOver = false;
  els.summary.hidden = true;
  els.problemCard.hidden = false;
  els.problemCard.classList.remove("is-veiled");
  buildPool();
  unlockInput();
  showProblem();
  updateScoreboard();
  Timer.start(state.duration);
  setTimerStatus("Running · one attempt per problem, speed bonus up to +5", "running");
  els.answerInput.focus();
}

function handleStart() {
  if (state.mode !== "competition") setMode("competition");
  if (Timer.isRunning()) {
    // Already running: the guard inside Timer.start() would make this safe
    // anyway, but there is nothing to do.
    setHoodFeature("timer");
    return;
  }
  if (!state.sessionStarted || state.sessionOver) {
    beginSession();
  } else {
    Timer.start();                 // resume after Stop
    unlockInput();
    els.problemCard.classList.remove("is-veiled");
    setTimerStatus("Running", "running");
  }
  setHoodFeature("timer");
}

function handleStop() {
  if (!Timer.isRunning()) return;
  Timer.stop();
  els.problemCard.classList.add("is-veiled");
  lockInput("Paused · press Start to resume");
  setTimerStatus("Paused", "paused");
  setHoodFeature("timer");
}

function handleReset() {
  clearTimeout(state.advanceTimeout);
  Timer.reset(state.duration);
  state.sessionStarted = false;
  state.sessionOver = false;
  state.session = newSession();
  els.summary.hidden = true;
  els.problemCard.hidden = false;
  updateScoreboard();
  buildPool();
  showProblem();
  if (state.mode === "competition") {
    els.problemCard.classList.add("is-veiled");
    lockInput("Press Start to begin the timed session");
    setTimerStatus("Ready", "ready");
  }
  setHoodFeature("timer");
}

// Time's up: stop the timer, lock the answer box, show the final score.
function endSession() {
  Timer.stop();
  clearTimeout(state.advanceTimeout);
  state.sessionOver = true;
  lockInput("Locked · time's up. Answers are closed.");
  els.timerPanel.classList.remove("is-urgent");
  setTimerStatus("Time! Session over", "over");

  const s = state.session;
  const previousBest = stats.highScores[state.duration] || 0;
  const isNewBest = s.score > previousBest;
  if (isNewBest) stats.highScores[state.duration] = s.score;
  saveStats();

  $("#summary-score").textContent = s.score;
  $("#summary-best").textContent = isNewBest && s.score > 0
    ? "New high score for " + Timer.format(state.duration) + " sessions!"
    : "High score to beat (" + Timer.format(state.duration) + " sessions): " + previousBest;
  $("#summary-correct").textContent = s.correct;
  $("#summary-attempted").textContent = s.attempted;
  $("#summary-accuracy").textContent = s.attempted ? Math.round(s.correct / s.attempted * 100) + "%" : "—";
  $("#summary-streak").textContent = s.bestStreak;

  const list = $("#summary-missed-list");
  list.innerHTML = "";
  if (s.missed.length === 0) {
    list.innerHTML = '<li class="none">None missed. Perfect accuracy!</li>';
  }
  s.missed.forEach(function (problem) {
    const item = document.createElement("li");
    item.innerHTML = trackBadge(problem.track) + '<span class="missed-math"></span><span class="missed-answer">Answer: <span></span></span>';
    renderMath(problem.latex, item.querySelector(".missed-math"), false);
    renderMath(problem.answer, item.querySelector(".missed-answer span"), false);
    list.appendChild(item);
  });
  $("#review-missed").disabled = s.missed.length === 0;

  els.problemCard.hidden = true;
  closeApproaches();
  els.summary.hidden = false;
  updateScoreboard();
  setHoodFeature("timer");
}

function reviewMissed() {
  const missed = state.session.missed.slice();
  setMode("classroom");
  if (missed.length === 0) return;
  state.pool = missed;
  state.index = 0;
  state.reviewing = true;
  updatePoolCount();
  showProblem();
}

/* --------------------------- MODES & FILTERS ------------------------- */

function setPressed(buttons, isActive) {
  buttons.forEach(function (button) {
    const active = isActive(button);
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", String(active));
  });
}

function setMode(mode) {
  state.mode = mode;
  document.body.dataset.mode = mode;
  setPressed($$("button[data-mode]"), function (b) { return b.dataset.mode === mode; });
  els.modeNote.textContent = mode === "classroom"
    ? "Untimed. Accuracy first, with step-by-step strategy breakdowns."
    : "Timed, AMC / MAO style. One attempt each; faster answers earn bonus points.";

  clearTimeout(state.advanceTimeout);
  Timer.reset(state.duration);
  state.sessionStarted = false;
  state.sessionOver = false;
  state.session = newSession();
  els.summary.hidden = true;
  els.problemCard.hidden = false;
  updateScoreboard();
  buildPool();
  unlockInput();
  showProblem();

  if (mode === "competition") {
    els.problemCard.classList.add("is-veiled");
    lockInput("Press Start to begin the timed session");
    setTimerStatus("Ready · pick a length, then press Start", "ready");
  } else {
    els.problemCard.classList.remove("is-veiled");
    setTimerStatus("Switch to Competition mode to race the clock.", "");
  }
}

// One handler for every track chip. "this" is not used; we read the
// data-track attribute from event.currentTarget instead.
function handleTrackClick(event) {
  state.track = event.currentTarget.dataset.track;
  setPressed($$("[data-track]"), function (b) { return b.dataset.track === state.track; });
  refreshAfterFilterChange();
}

function handleLevelClick(event) {
  state.level = event.currentTarget.dataset.level;        // the Honors toggle
  setPressed($$("[data-level]"), function (b) { return b.dataset.level === state.level; });
  document.body.classList.toggle("honors-on", state.level === "honors");
  refreshAfterFilterChange();
}

function refreshAfterFilterChange() {
  buildPool();     // mid-session the clock keeps running; only the pool changes
  showProblem();
  setHoodFeature("filters");
}

/* ------------------------- 5. EVENT LISTENERS ------------------------ */

// The <form> "submit" event fires for BOTH a click on "Check Answer"
// and the Enter key inside the input — one handler covers both.
function handleSubmit(event) {
  event.preventDefault();                 // stop the browser from reloading the page
  if (state.locked || !state.current) return;

  const typed = els.answerInput.value.trim();
  if (typed === "") {
    showFeedback("info", "Type an answer first.");
    return;
  }
  if (state.solved) {
    showFeedback("info", "Already solved! Press <kbd>N</kbd> for the next problem.");
    return;
  }

  const problem = state.current;
  const correct = checkAnswer(typed, problem);
  state.attempts += 1;
  const points = recordAttempt(problem, correct, state.attempts === 1);
  saveStats();
  updateScoreboard();                     // real-time score, streak, accuracy

  els.answerForm.classList.toggle("is-correct", correct);
  els.answerForm.classList.toggle("is-wrong", !correct);

  if (correct) {
    state.solved = true;
    showFeedback("correct",
      "<strong>Correct!</strong> +" + points + " points · streak " + state.session.streak +
      (state.mode === "classroom" ? ' <span class="feedback-tip">Open <em>Compare Approaches</em> to see the fastest method.</span>' : ""));
  } else if (state.mode === "classroom") {
    showFeedback("wrong", "<strong>Try again.</strong> Not quite. Check signs and simplify, or open <em>Compare Approaches</em> for a hint.");
  } else {
    showFeedback("wrong", "<strong>Incorrect.</strong> Streak reset. Moving on…");
  }

  // Competition: one attempt, then auto-advance after a short pause.
  if (state.mode === "competition") {
    state.solved = true;
    state.advanceTimeout = setTimeout(nextProblem, 900);
  }
  setHoodFeature("submit");
}

function handleKeydown(event) {
  if (event.key === "Escape") { closeHood(); return; }
  const tag = event.target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
  if (event.ctrlKey || event.metaKey || event.altKey) return;

  const key = event.key.toLowerCase();
  if (key === "/") { event.preventDefault(); if (!state.locked) els.answerInput.focus(); }
  else if (key === "n" && state.view === "practice") { nextProblem(); }
  else if (key === "c" && state.view === "practice") { toggleApproaches(); }
  else if (key === "s" && state.view === "practice") { Timer.isRunning() ? handleStop() : handleStart(); }
  else if (key === "u") { toggleHood(); }
}

function wireEvents() {
  // Pass the function by NAME. Writing handleSubmit() here would call it
  // immediately, once, while the page loads — a classic bug.
  els.answerForm.addEventListener("submit", handleSubmit);

  $("#start-btn").addEventListener("click", handleStart);
  $("#stop-btn").addEventListener("click", handleStop);
  $("#reset-btn").addEventListener("click", handleReset);
  els.nextBtn.addEventListener("click", nextProblem);
  els.compareBtn.addEventListener("click", toggleApproaches);
  $("#beat-score").addEventListener("click", beginSession);
  $("#review-missed").addEventListener("click", reviewMissed);

  $$("button[data-mode]").forEach(function (button) {
    button.addEventListener("click", function () { setMode(button.dataset.mode); });
  });
  $$("[data-track]").forEach(function (button) {
    button.addEventListener("click", handleTrackClick);
  });
  $$("[data-level]").forEach(function (button) {
    button.addEventListener("click", handleLevelClick);
  });

  els.durationSelect.addEventListener("change", function () {
    state.duration = Number(els.durationSelect.value);
    if (Timer.isRunning()) return;            // never change length mid-session
    if (state.mode === "competition") {
      handleReset();
    } else {
      Timer.reset(state.duration);
      updateScoreboard();
    }
  });

  $$("[data-view]").forEach(function (tab) {
    tab.addEventListener("click", function () { showView(tab.dataset.view); });
  });

  $("#hood-toggle").addEventListener("click", toggleHood);
  $("#hood-close").addEventListener("click", closeHood);
  $("#reset-stats").addEventListener("click", resetStats);


  document.addEventListener("keydown", handleKeydown);
}

/* ------------------------------ VIEWS -------------------------------- */

function showView(name) {
  state.view = name;
  $$("[data-view]").forEach(function (tab) {
    const active = tab.dataset.view === name;
    tab.classList.toggle("is-active", active);
    tab.setAttribute("aria-selected", String(active));
  });
  $$(".view").forEach(function (view) {
    const active = view.id === "view-" + name;
    view.hidden = !active;
    view.classList.toggle("is-active", active);
  });
  if (name === "progress") renderProgress();
}

/* ------------------------- 6a. PROGRESS ------------------------------ */

function percent(record) {
  return record.attempted ? Math.round(record.correct / record.attempted * 100) : 0;
}

function barRow(label, record, className) {
  return '<div class="bar-row">' +
    '<span class="bar-label">' + label + "</span>" +
    '<span class="bar-track"><span class="bar-fill ' + className + '" style="width:' + percent(record) + '%"></span></span>' +
    '<span class="bar-value">' + (record.attempted ? percent(record) + "% · " + record.correct + "/" + record.attempted : "—") + "</span>" +
  "</div>";
}

function renderProgress() {
  let html = "";
  Object.keys(TRACKS).forEach(function (key) {
    html += barRow(TRACKS[key].label, stats.tracks[key], "fill-" + key);
  });
  html += '<hr class="rule">';
  html += barRow("Standard level", stats.levels.standard, "fill-standard");
  html += barRow("Honors level", stats.levels.honors, "fill-honors");
  $("#track-stats").innerHTML = html;

  const totals = Object.keys(stats.tracks).reduce(function (sum, key) {
    sum.attempted += stats.tracks[key].attempted;
    sum.correct += stats.tracks[key].correct;
    return sum;
  }, { attempted: 0, correct: 0 });
  const highs = ["60", "180", "300", "600"].map(function (sec) {
    return "<div><dt>High score · " + Timer.format(Number(sec)) + "</dt><dd>" + (stats.highScores[sec] || 0) + "</dd></div>";
  }).join("");
  $("#records").innerHTML =
    "<div><dt>Problems attempted</dt><dd>" + totals.attempted + "</dd></div>" +
    "<div><dt>Overall accuracy</dt><dd>" + (totals.attempted ? percent(totals) + "%" : "—") + "</dd></div>" +
    "<div><dt>Best streak</dt><dd>" + stats.bestStreak + "</dd></div>" + highs;

  const history = $("#history");
  history.innerHTML = "";
  if (stats.history.length === 0) {
    history.innerHTML = '<li class="empty-note">No problems yet. Go solve one!</li>';
    return;
  }
  stats.history.slice(0, 14).forEach(function (entry) {
    const problem = PROBLEMS.filter(function (p) { return p.id === entry.id; })[0];
    if (!problem) return;
    const item = document.createElement("li");
    item.className = entry.correct ? "is-correct" : "is-wrong";
    item.innerHTML = '<span class="mark" aria-label="' + (entry.correct ? "correct" : "missed") + '">' + (entry.correct ? "✓" : "✗") + "</span>" +
      trackBadge(problem.track) + (problem.isHonors ? '<span class="badge badge-honors">Honors</span>' : "") +
      '<span class="history-topic">' + escapeHTML(problem.topic) + "</span>" +
      '<span class="history-mode">' + entry.mode + "</span>";
    history.appendChild(item);
  });
}

// Two-click confirm, built into the page: window.confirm() is blocked in some
// embedded viewers, and an in-page step works everywhere.
function resetStats() {
  const button = $("#reset-stats");
  if (!button.dataset.armed) {
    button.dataset.armed = "yes";
    button.textContent = "Click again to erase all stats";
    setTimeout(function () {
      delete button.dataset.armed;
      button.textContent = "Reset Stats";
    }, 4000);
    return;
  }
  delete button.dataset.armed;
  button.textContent = "Reset Stats";
  stats = emptyStats();
  saveStats();
  renderProgress();
  updateScoreboard();
}

/* -------------------- 6b. JS UNDER THE HOOD DRAWER ------------------- */

// Each feature points at REAL functions on this page. fn.toString()
// returns a function's own source code, so the drawer can never drift
// out of date with what is actually running.
const HOOD_FEATURES = {
  katex: {
    tab: "KaTeX",
    title: "katex.render()",
    file: "js/app.js",
    desc: "Renders the active problem into one element. Called every time a new problem appears, never on the whole page.",
    source: function () { return [renderMath.toString(), renderRichText.toString()]; }
  },
  timer: {
    tab: "Timer guard",
    title: "clearInterval() guard",
    file: "js/timer.js",
    desc: "clearInterval() runs before every setInterval(), so clicking Start twice can never stack two timers.",
    source: function () { return [Timer.start.toString(), Timer.stop.toString()]; }
  },
  submit: {
    tab: "Submit listener",
    title: 'addEventListener("submit")',
    file: "js/app.js",
    desc: "One <form> submit handler covers the button AND the Enter key, then updates score, streak, and accuracy.",
    source: function () {
      return ['// attached once, in wireEvents():\nels.answerForm.addEventListener("submit", handleSubmit);', handleSubmit.toString()];
    }
  },
  filters: {
    tab: "Filters",
    title: "Track & Honors filters",
    file: "js/app.js",
    desc: "Click listeners on the chips read data-* attributes and rebuild the problem pool.",
    source: function () { return [handleLevelClick.toString(), buildPool.toString()]; }
  }
};

// Remove the shared indentation that nested functions carry.
function dedent(code) {
  const lines = code.split("\n");
  const indents = lines.slice(1)
    .filter(function (line) { return line.trim() !== ""; })
    .map(function (line) { return line.match(/^ */)[0].length; });
  const cut = indents.length ? Math.min.apply(null, indents.concat([lines[lines.length - 1].match(/^ */)[0].length])) : 0;
  return lines.map(function (line, i) { return i === 0 ? line : line.slice(Math.min(cut, line.match(/^ */)[0].length)); }).join("\n");
}

// Minimal syntax colouring: comments, strings, keywords, numbers, calls.
function highlight(code) {
  const pattern = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|\b(function|const|let|var|return|if|else|for|while|new|typeof|true|false|null|undefined)\b|\b(\d+(?:\.\d+)?)\b|([A-Za-z_$][\w$]*)(?=\()/g;
  let html = "";
  let last = 0;
  let match;
  while ((match = pattern.exec(code)) !== null) {
    html += escapeHTML(code.slice(last, match.index));
    const kind = match[1] ? "c" : match[2] ? "s" : match[3] ? "k" : match[4] ? "n" : "f";
    html += '<span class="tok-' + kind + '">' + escapeHTML(match[0]) + "</span>";
    last = match.index + match[0].length;
  }
  return html + escapeHTML(code.slice(last));
}

function renderHoodTabs() {
  $("#hood-tabs").innerHTML = Object.keys(HOOD_FEATURES).map(function (key) {
    const active = key === state.hoodFeature;
    return '<button type="button" class="hood-tab' + (active ? " is-active" : "") + '" aria-pressed="' + active + '" data-feature="' + key + '">' + HOOD_FEATURES[key].tab + "</button>";
  }).join("");
  $$("#hood-tabs [data-feature]").forEach(function (button) {
    button.addEventListener("click", function () { setHoodFeature(button.dataset.feature); });
  });
}

function setHoodFeature(key) {
  state.hoodFeature = key;
  const feature = HOOD_FEATURES[key];
  $("#hood-title").textContent = feature.title;
  $("#hood-file").textContent = feature.file;
  $("#hood-desc").textContent = feature.desc;
  $("#hood-code").innerHTML = highlight(feature.source().map(dedent).join("\n\n"));
  renderHoodTabs();
}

function openHood() {
  document.body.classList.add("hood-open");
  $("#hood").setAttribute("aria-hidden", "false");
  $("#hood-toggle").setAttribute("aria-expanded", "true");
}
function closeHood() {
  document.body.classList.remove("hood-open");
  $("#hood").setAttribute("aria-hidden", "true");
  $("#hood-toggle").setAttribute("aria-expanded", "false");
}
function toggleHood() {
  if (document.body.classList.contains("hood-open")) closeHood(); else openHood();
}

/* ------------------------------ START -------------------------------- */

function init() {
  document.body.dataset.mode = state.mode;
  wireEvents();
  buildPool();
  showProblem();
  updateScoreboard();
  setHoodFeature("katex");
  els.timerDisplay.textContent = Timer.format(state.duration);
}

// Scripts use "defer", so the HTML (and KaTeX) are ready by now.
init();
