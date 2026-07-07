/* ==========================================================================
   PRODIGY_WD_03 — Tic Tac Toe
   script.js
   Vanilla JavaScript — no frameworks, no dependencies.
   ========================================================================== */

// -------------------------------------------------------------------------
// 1. DOM References
// -------------------------------------------------------------------------
const boardEl = document.getElementById('board');
const turnTextEl = document.getElementById('turnText');
const turnDotEl = document.getElementById('turnDot');

const scoreXEl = document.getElementById('scoreX');
const scoreOEl = document.getElementById('scoreO');
const scoreDrawEl = document.getElementById('scoreDraw');

const restartBtn = document.getElementById('restartBtn');
const newGameBtn = document.getElementById('newGameBtn');

const modalOverlay = document.getElementById('modalOverlay');
const modalIcon = document.getElementById('modalIcon');
const modalTitle = document.getElementById('modalTitle');
const modalSubtext = document.getElementById('modalSubtext');
const modalPlayAgainBtn = document.getElementById('modalPlayAgainBtn');

// -------------------------------------------------------------------------
// 2. Game State
// -------------------------------------------------------------------------
// board: array of 9 cells representing the 3x3 grid, '' means empty
let board = Array(9).fill('');
let currentPlayer = 'X';   // 'X' always starts
let gameActive = true;     // becomes false once a game round ends

let scores = { X: 0, O: 0, Draw: 0 };

// All possible winning combinations (rows, columns, diagonals)
const WINNING_COMBOS = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8], // rows
  [0, 3, 6], [1, 4, 7], [2, 5, 8], // columns
  [0, 4, 8], [2, 4, 6]             // diagonals
];

// -------------------------------------------------------------------------
// 3. Sound Effects (generated using the Web Audio API — no external files)
// -------------------------------------------------------------------------
// Using Web Audio API avoids needing extra .mp3/.wav asset files, keeping
// the project 100% self-contained while still providing audio feedback.
let audioCtx = null;

function getAudioContext() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  return audioCtx;
}

function playTone(frequency, duration, type = 'sine', volume = 0.15) {
  try {
    const ctx = getAudioContext();
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();

    oscillator.type = type;
    oscillator.frequency.value = frequency;
    gainNode.gain.value = volume;

    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);

    oscillator.start();
    gainNode.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
    oscillator.stop(ctx.currentTime + duration);
  } catch (err) {
    // Fails silently if the browser blocks audio before user interaction
    console.warn('Audio playback unavailable:', err);
  }
}

function playClickSound() {
  playTone(420, 0.12, 'triangle', 0.12);
}

function playWinSound() {
  // Simple ascending arpeggio to signal victory
  playTone(523.25, 0.15, 'sine', 0.15);       // C5
  setTimeout(() => playTone(659.25, 0.15, 'sine', 0.15), 130); // E5
  setTimeout(() => playTone(783.99, 0.25, 'sine', 0.15), 260); // G5
}

function playDrawSound() {
  playTone(300, 0.3, 'sawtooth', 0.1);
}

// -------------------------------------------------------------------------
// 4. Board Rendering
// -------------------------------------------------------------------------
function renderBoard() {
  boardEl.innerHTML = ''; // clear existing cells before re-rendering

  board.forEach((value, index) => {
    const cell = document.createElement('div');
    cell.classList.add('cell');
    cell.setAttribute('role', 'gridcell');
    cell.setAttribute('data-index', index);
    cell.setAttribute('tabindex', '0');
    cell.setAttribute('aria-label', `Cell ${index + 1}`);

    if (value) {
      cell.textContent = value;
      cell.classList.add('filled', value === 'X' ? 'mark-x' : 'mark-o');
    }

    cell.addEventListener('click', () => handleCellClick(index));
    cell.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleCellClick(index);
      }
    });

    boardEl.appendChild(cell);
  });
}

// -------------------------------------------------------------------------
// 5. Turn Indicator
// -------------------------------------------------------------------------
function updateTurnIndicator() {
  turnTextEl.textContent = `Player ${currentPlayer}'s turn`;
  turnDotEl.style.background = currentPlayer === 'X' ? 'var(--color-x)' : 'var(--color-o)';
  turnDotEl.style.boxShadow = `0 0 12px ${currentPlayer === 'X' ? 'var(--color-x)' : 'var(--color-o)'}`;
}

// -------------------------------------------------------------------------
// 6. Handling a Cell Click
// -------------------------------------------------------------------------
function handleCellClick(index) {
  // Ignore click if game has ended or cell is already filled
  if (!gameActive || board[index] !== '') return;

  board[index] = currentPlayer;
  playClickSound();

  // Re-render only the specific cell for a nice "pop" animation
  const cellEl = boardEl.querySelector(`[data-index="${index}"]`);
  cellEl.textContent = currentPlayer;
  cellEl.classList.add('filled', currentPlayer === 'X' ? 'mark-x' : 'mark-o', 'pop');

  const result = checkGameResult();

  if (result.winner) {
    endRound(result);
  } else if (board.every(cell => cell !== '')) {
    endRound({ winner: null, isDraw: true });
  } else {
    // Switch turns
    currentPlayer = currentPlayer === 'X' ? 'O' : 'X';
    updateTurnIndicator();
  }
}

// -------------------------------------------------------------------------
// 7. Win / Draw Detection
// -------------------------------------------------------------------------
function checkGameResult() {
  for (const combo of WINNING_COMBOS) {
    const [a, b, c] = combo;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a], combo, isDraw: false };
    }
  }
  return { winner: null, combo: null, isDraw: false };
}

// -------------------------------------------------------------------------
// 8. End of Round Handling (win or draw)
// -------------------------------------------------------------------------
function endRound({ winner, combo, isDraw }) {
  gameActive = false;

  if (winner) {
    highlightWinningCells(combo);
    scores[winner]++;
    updateScoreboard();
    playWinSound();
    showModal({
      icon: '🏆',
      title: `Player ${winner} Wins!`,
      subtext: 'Congratulations on the victory! Ready for another round?'
    });
  } else if (isDraw) {
    scores.Draw++;
    updateScoreboard();
    playDrawSound();
    showModal({
      icon: '🤝',
      title: "It's a Draw!",
      subtext: 'Nobody wins this time. Give it another shot!'
    });
  }

  disableBoard();
}

function highlightWinningCells(combo) {
  combo.forEach(index => {
    const cellEl = boardEl.querySelector(`[data-index="${index}"]`);
    cellEl.classList.add('win-cell');
  });
}

function disableBoard() {
  document.querySelectorAll('.cell').forEach(cell => cell.classList.add('disabled'));
}

// -------------------------------------------------------------------------
// 9. Scoreboard
// -------------------------------------------------------------------------
function updateScoreboard() {
  scoreXEl.textContent = scores.X;
  scoreOEl.textContent = scores.O;
  scoreDrawEl.textContent = scores.Draw;
}

// -------------------------------------------------------------------------
// 10. Modal Controls
// -------------------------------------------------------------------------
function showModal({ icon, title, subtext }) {
  modalIcon.textContent = icon;
  modalTitle.textContent = title;
  modalSubtext.textContent = subtext;
  modalOverlay.classList.add('active');
}

function hideModal() {
  modalOverlay.classList.remove('active');
}

// -------------------------------------------------------------------------
// 11. Restart Round (keeps scoreboard, resets board only)
// -------------------------------------------------------------------------
function restartRound() {
  board = Array(9).fill('');
  currentPlayer = 'X';
  gameActive = true;
  hideModal();
  renderBoard();
  updateTurnIndicator();
}

// -------------------------------------------------------------------------
// 12. New Game (resets board AND scoreboard)
// -------------------------------------------------------------------------
function startNewGame() {
  scores = { X: 0, O: 0, Draw: 0 };
  updateScoreboard();
  restartRound();
}

// -------------------------------------------------------------------------
// 13. Event Listeners
// -------------------------------------------------------------------------
restartBtn.addEventListener('click', restartRound);
newGameBtn.addEventListener('click', startNewGame);
modalPlayAgainBtn.addEventListener('click', restartRound);

// Allow clicking the dark overlay area to dismiss modal without restarting
modalOverlay.addEventListener('click', (e) => {
  if (e.target === modalOverlay) {
    hideModal();
  }
});

// -------------------------------------------------------------------------
// 14. Initialize the App
// -------------------------------------------------------------------------
function init() {
  renderBoard();
  updateTurnIndicator();
  updateScoreboard();
}

init();
