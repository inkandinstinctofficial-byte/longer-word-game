import { WORDS } from './words.js';

// ---------- letter pool & values ----------
const LETTER_WEIGHTS = {
  A: 11, B: 2, C: 3, D: 5, E: 13, F: 2, G: 3, H: 6, I: 10, J: 1, K: 1, L: 5,
  M: 3, N: 7, O: 9, P: 2, Q: 1, R: 6, S: 7, T: 9, U: 5, V: 1, W: 2, X: 1, Y: 2, Z: 1
};
const LETTER_VALUES = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 8, K: 5, L: 1,
  M: 3, N: 1, O: 1, P: 3, Q: 10, R: 1, S: 1, T: 1, U: 1, V: 4, W: 4, X: 8, Y: 4, Z: 10
};
const VOWELS = new Set(['A', 'E', 'I', 'O', 'U']);
const LETTER_BAG = [];
for (const [letter, weight] of Object.entries(LETTER_WEIGHTS)) {
  for (let i = 0; i < weight; i++) LETTER_BAG.push(letter);
}

const SIZE = 5;
const ROUND_SECONDS = 120;
const MAX_MISTAKES = 3;

// ---------- tiny seeded RNG (for screenshot states) ----------
function mulberry32(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------- state ----------
const state = {
  screen: 'howto',          // 'howto' | 'playing' | 'over'
  board: [],                // 25 letters
  trace: [],                // cell indices being traced
  tracing: false,
  found: [],                // accepted words, in order
  score: 0,
  combo: 0,                 // current streak of accepted words
  bestCombo: 0,
  mistakes: 0,
  required: 3,              // next word must be this long or longer
  timeLeft: ROUND_SECONDS,
  timerId: null,
  endReason: ''
};

// ---------- DOM ----------
const $ = (id) => document.getElementById(id);
const gridEl = $('grid');
const scoreEl = $('score');
const timerEl = $('timer');
const comboEl = $('combo');
const mistakesEl = $('mistakes');
const timebarEl = $('timebar-fill');
const requiredEl = $('required');
const traceEl = $('trace-word');
const feedbackEl = $('feedback');
const foundListEl = $('found-list');
const foundCountEl = $('found-count');

// ---------- helpers ----------
function randomLetter(rng = Math.random) {
  return LETTER_BAG[Math.floor(rng() * LETTER_BAG.length)];
}

function vowelCount(board) {
  return board.filter((l) => VOWELS.has(l)).length;
}

// Draw a replacement letter, keeping the board's vowel balance playable.
function replacementLetter(board) {
  const v = vowelCount(board);
  if (v < 7) return 'AEIOU'[Math.floor(Math.random() * 5)];
  if (v > 13) {
    const consonants = LETTER_BAG.filter((l) => !VOWELS.has(l));
    return consonants[Math.floor(Math.random() * consonants.length)];
  }
  return randomLetter();
}

function newBoard(rng = Math.random) {
  const board = [];
  for (let i = 0; i < SIZE * SIZE; i++) board.push(randomLetter(rng));
  // Guarantee a playable vowel balance.
  let guard = 0;
  while (vowelCount(board) < 8 && guard++ < 50) {
    board[Math.floor(rng() * board.length)] = 'AEIOU'[Math.floor(rng() * 5)];
  }
  guard = 0;
  while (vowelCount(board) > 13 && guard++ < 50) {
    const idx = board.findIndex((l) => VOWELS.has(l));
    if (idx === -1) break;
    board[idx] = replacementLetter(board);
  }
  return board;
}

function rowCol(idx) { return [Math.floor(idx / SIZE), idx % SIZE]; }
function isAdjacent(a, b) {
  const [r1, c1] = rowCol(a);
  const [r2, c2] = rowCol(b);
  return Math.abs(r1 - r2) <= 1 && Math.abs(c1 - c2) <= 1 && a !== b;
}

function currentWord() {
  return state.trace.map((i) => state.board[i]).join('');
}

function wordScore(word) {
  const base = [...word].reduce((sum, ch) => sum + LETTER_VALUES[ch], 0);
  return base * word.length;
}

// ---------- rendering ----------
function buildGrid() {
  gridEl.innerHTML = '';
  state.board.forEach((letter, idx) => {
    const tile = document.createElement('button');
    tile.className = 'tile';
    tile.dataset.idx = idx;
    tile.innerHTML = `${letter}<small>${LETTER_VALUES[letter]}</small>`;
    tile.addEventListener('pointerdown', (e) => { e.preventDefault(); startTrace(idx); });
    tile.addEventListener('pointerenter', () => { if (state.tracing) extendTrace(idx); });
    tile.addEventListener('pointerup', () => { if (state.tracing) endTrace(); });
    gridEl.appendChild(tile);
  });
  // Releasing the pointer anywhere ends the trace.
  document.addEventListener('pointerup', () => { if (state.tracing) endTrace(); });
}

function paintTrace() {
  document.querySelectorAll('.tile').forEach((tile) => {
    const idx = Number(tile.dataset.idx);
    tile.classList.toggle('traced', state.trace.includes(idx));
  });
  traceEl.textContent = currentWord() || '\u00a0';
}

function renderHud() {
  scoreEl.textContent = state.score;
  const m = Math.floor(state.timeLeft / 60);
  const s = Math.floor(state.timeLeft % 60);
  timerEl.textContent = `${m}:${String(s).padStart(2, '0')}`;
  timebarEl.style.width = `${Math.max(0, (state.timeLeft / ROUND_SECONDS) * 100)}%`;
  comboEl.textContent = `\u00d7${Math.max(1, Math.min(state.combo, 5))}`;
  mistakesEl.textContent = '\u25cf '.repeat(MAX_MISTAKES - state.mistakes).trim() ||
    '\u2014';
  requiredEl.textContent = `${state.required}+ letters`;
  foundCountEl.textContent = state.found.length;
  foundListEl.innerHTML = state.found.length
    ? state.found.map((w) => `<li>${w}</li>`).join('')
    : '<li class="empty">None yet — trace your first word.</li>';
}

function setFeedback(text, kind = '') {
  feedbackEl.textContent = text;
  feedbackEl.className = `feedback ${kind}`;
}

function showScreen(name) {
  state.screen = name;
  $('howto').classList.toggle('hidden', name !== 'howto');
  $('game').classList.toggle('hidden', name !== 'playing');
  $('end').classList.toggle('hidden', name !== 'over');
}

// ---------- tracing ----------
function startTrace(idx) {
  if (state.screen !== 'playing') return;
  state.tracing = true;
  state.trace = [idx];
  paintTrace();
}

function extendTrace(idx) {
  if (state.trace.includes(idx)) return;
  const last = state.trace[state.trace.length - 1];
  if (!isAdjacent(last, idx)) return;
  state.trace.push(idx);
  paintTrace();
}

function clearTrace() {
  state.trace = [];
  state.tracing = false;
  paintTrace();
}

function endTrace() {
  // Releasing the pointer ends the drag but does not play the word:
  // the player reviews the trace, then presses "Play word" (or Enter).
  state.tracing = false;
}

// ---------- playing a word ----------
function submitWord() {
  const word = currentWord();
  if (word.length < 2) { clearTrace(); return; }

  if (word.length < state.required) {
    registerMistake(`Too short — you need ${state.required}+ letters.`);
    clearTrace();
    return;
  }
  if (state.found.includes(word)) {
    registerMistake(`${word} was already played.`);
    clearTrace();
    return;
  }
  if (!WORDS.has(word.toLowerCase())) {
    registerMistake(`${word} is not in the dictionary.`);
    clearTrace();
    return;
  }

  // Accepted!
  const comboMult = Math.min(state.combo + 1, 5);
  const points = wordScore(word) * comboMult;
  state.score += points;
  state.combo += 1;
  state.bestCombo = Math.max(state.bestCombo, state.combo);
  state.found.push(word);
  state.required = word.length + 1;

  // Replace the used letters with fresh ones.
  const used = [...state.trace];
  used.forEach((idx) => {
    state.board[idx] = replacementLetter(state.board);
  });
  clearTrace();
  buildGrid();
  used.forEach((idx) => {
    const tile = gridEl.children[idx];
    if (tile) tile.classList.add('fresh');
  });

  setFeedback(`${word} +${points} points!${comboMult > 1 ? ` Combo ×${comboMult}.` : ''} Next: ${state.required}+ letters.`, 'good');
  renderHud();
}

function registerMistake(message) {
  state.mistakes += 1;
  state.combo = 0;
  setFeedback(message, 'bad');
  renderHud();
  if (state.mistakes >= MAX_MISTAKES) endRound('Three mistakes — round over.');
}

// ---------- round lifecycle ----------
function startRound() {
  state.board = newBoard();
  state.trace = [];
  state.tracing = false;
  state.found = [];
  state.score = 0;
  state.combo = 0;
  state.bestCombo = 0;
  state.mistakes = 0;
  state.required = 3;
  state.timeLeft = ROUND_SECONDS;
  state.endReason = '';
  buildGrid();
  paintTrace();
  setFeedback('Trace a word to begin.');
  renderHud();
  showScreen('playing');
  clearInterval(state.timerId);
  const startedAt = Date.now();
  state.timerId = setInterval(() => {
    state.timeLeft = Math.max(0, ROUND_SECONDS - (Date.now() - startedAt) / 1000);
    renderHud();
    if (state.timeLeft <= 0) endRound("Time's up.");
  }, 250);
}

function endRound(reason) {
  clearInterval(state.timerId);
  state.endReason = reason;
  $('end-reason').textContent = reason;
  $('final-score').textContent = state.score;
  $('final-words').textContent = state.found.length;
  const longest = state.found.reduce((a, b) => (b.length > a.length ? b : a), '');
  $('final-longest').textContent = longest || '—';
  $('final-combo').textContent = `\u00d7${Math.max(1, state.bestCombo)}`;
  $('final-list').innerHTML = state.found.length
    ? state.found.map((w) => `<li>${w}</li>`).join('')
    : '<li>No words found — try again!</li>';
  showScreen('over');
}

// ---------- screenshot states (real game states, fixed for renders) ----------
// ?shot=playing  — mid-round, a 6-letter word mid-trace
// ?shot=playing2 — mid-round, further along, combo x3
// ?shot=end      — end-of-round screen
function demoSetup(shot) {
  const rng = mulberry32(20261203);
  const fill = () => randomLetter(rng);
  let board = Array.from({ length: 25 }, fill);

  if (shot === 'playing' || shot === 'playing2') {
    // Lay a real word along a path, then trace it.
    const path = shot === 'playing'
      ? { word: 'GARDEN', cells: [0, 1, 2, 7, 12, 13] }   // G A R D E N
      : { word: 'PLANET', cells: [5, 6, 7, 12, 13, 18] }; // P L A N E T
    path.cells.forEach((idx, i) => { board[idx] = path.word[i]; });
    state.board = board;
    state.trace = [...path.cells];
    state.tracing = false;
    if (shot === 'playing') {
      state.found = ['LIGHT', 'SONG'];
      state.score = 240;
      state.combo = 2;
      state.bestCombo = 2;
      state.required = 5;
      state.timeLeft = 84;
      state.mistakes = 0;
      buildGrid();
      paintTrace();
      setFeedback('LIGHT +42 · SONG +58 — nice chain! Press Play word to play GARDEN.', 'good');
    } else {
      state.found = ['LIGHT', 'SONG', 'RIVER', 'GARDEN'];
      state.score = 512;
      state.combo = 3;
      state.bestCombo = 3;
      state.required = 7;
      state.timeLeft = 47;
      state.mistakes = 1;
      buildGrid();
      paintTrace();
      setFeedback('GARDEN +168! Combo ×3 — PLANET is on the board. Press Play word to play it.', 'good');
    }
    renderHud();
    showScreen('playing');
    return;
  }

  if (shot === 'end') {
    state.found = ['LIGHT', 'SONG', 'RIVER', 'GARDEN', 'PLANET', 'STREAM'];
    state.score = 1480;
    state.combo = 0;
    state.bestCombo = 4;
    endRound("Time's up.");
    return;
  }
}

// ---------- wire up ----------
$('start-btn').addEventListener('click', startRound);
$('again-btn').addEventListener('click', startRound);
$('clear-btn').addEventListener('click', clearTrace);
$('submit-btn').addEventListener('click', () => { if (state.trace.length) submitWord(); });
document.addEventListener('keydown', (e) => {
  if (state.screen !== 'playing') return;
  if (e.key === 'Enter' && state.trace.length) submitWord();
  if (e.key === 'Backspace' || e.key === 'Escape') clearTrace();
});

// ---------- boot ----------
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) {
  demoSetup(shot);
} else {
  showScreen('howto');
}
