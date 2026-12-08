/**
 * Camada de interface: liga o estado puro (game.js) ao DOM, ao áudio e à entrada.
 */
import {
  COLORS,
  createGame,
  startGame,
  finishPlayback,
  press,
  nextRound,
  playbackTimeline,
} from './game.js';
import { createStore } from './storage.js';
import { createAudio } from './audio.js';

const PLAYBACK_LEAD_MS = 600; // pausa antes de exibir a sequência
const NEXT_ROUND_MS = 750; // pausa após completar uma rodada
const PRESS_FLASH_MS = 220; // duração do brilho ao tocar
const GAME_OVER_DELAY_MS = 700; // deixa o som/tremida de erro acontecer

const KEY_TO_COLOR = { q: 0, w: 1, a: 2, s: 3, 1: 0, 2: 1, 3: 2, 4: 3 };

const $ = (sel) => document.querySelector(sel);
const el = {
  board: $('#board'),
  pads: [...document.querySelectorAll('.pad')].sort((a, b) => a.dataset.color - b.dataset.color),
  score: $('#score'),
  round: $('#round'),
  best: $('#best'),
  status: $('#status'),
  mute: $('#mute'),
  play: $('#play'),
  again: $('#again'),
  startScreen: $('#screen-start'),
  overScreen: $('#screen-over'),
  overScore: $('#over-score'),
  overBest: $('#over-best'),
  newBest: $('#new-best'),
};

const safeLocalStorage = () => {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
};

const store = createStore(safeLocalStorage());
const audio = createAudio({ muted: store.getMuted() });
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

let state = createGame();

/* ---------- timers canceláveis ---------- */

let timers = [];
const later = (ms, fn) => {
  const id = setTimeout(() => {
    timers = timers.filter((t) => t !== id);
    fn();
  }, ms);
  timers.push(id);
};
const cancelAll = () => {
  timers.forEach(clearTimeout);
  timers = [];
  el.pads.forEach((pad) => pad.classList.remove('is-lit'));
  document.body.dataset.lit = '';
};

/* ---------- render ---------- */

const STATUS = {
  idle: () => 'Pronto para começar',
  showing: (s) => `Rodada ${s.sequence.length} · observe…`,
  input: (s) => `Sua vez · ${s.step}/${s.sequence.length}`,
  complete: () => 'Boa! Prepare-se…',
  over: () => 'Fim de jogo',
};

const render = () => {
  const { phase, sequence, step, score } = state;
  el.board.dataset.phase = phase;
  el.score.textContent = String(score);
  el.round.textContent = phase === 'idle' ? '–' : String(sequence.length);
  el.best.textContent = String(store.getBest());
  el.status.textContent = STATUS[phase]({ sequence, step });
  el.board.style.setProperty('--progress', sequence.length ? step / sequence.length : 0);

  const accepting = phase === 'input';
  el.pads.forEach((pad) => {
    pad.setAttribute('aria-disabled', String(!accepting));
    pad.tabIndex = accepting ? 0 : -1;
  });
};

const renderMute = () => {
  el.mute.setAttribute('aria-pressed', String(audio.muted));
  el.mute.classList.toggle('is-muted', audio.muted);
};

const showScreen = (screen) => {
  for (const s of [el.startScreen, el.overScreen]) s.hidden = s !== screen;
  screen?.querySelector('.cta')?.focus({ preventScroll: true });
};

/* ---------- efeitos ---------- */

const light = (color, ms, { sound = true } = {}) => {
  const pad = el.pads[color];
  pad.classList.remove('is-lit');
  void pad.offsetWidth; // reinicia a animação se a mesma cor repetir
  pad.classList.add('is-lit');
  document.body.dataset.lit = COLORS[color];
  if (sound) audio.tone(color, ms);
  later(ms, () => {
    pad.classList.remove('is-lit');
    if (document.body.dataset.lit === COLORS[color]) document.body.dataset.lit = '';
  });
};

const playback = () => {
  const { steps, total } = playbackTimeline(state.sequence, state.sequence.length);
  for (const { color, start, end } of steps) {
    later(PLAYBACK_LEAD_MS + start, () => light(color, end - start));
  }
  later(PLAYBACK_LEAD_MS + total + 80, () => {
    state = finishPlayback(state);
    render();
  });
};

const shake = () => {
  if (reducedMotion.matches) return;
  el.board.classList.remove('is-shaking');
  void el.board.offsetWidth;
  el.board.classList.add('is-shaking');
};

/* ---------- fluxo ---------- */

const start = () => {
  audio.unlock();
  cancelAll();
  showScreen(null);
  state = startGame(state);
  render();
  el.board.focus({ preventScroll: true });
  playback();
};

const gameOver = () => {
  const isNewBest = store.saveScore(state.score);
  audio.error();
  shake();
  render();
  later(GAME_OVER_DELAY_MS, () => {
    el.overScore.textContent = String(state.score);
    el.overBest.textContent = String(store.getBest());
    el.newBest.hidden = !isNewBest;
    showScreen(el.overScreen);
  });
};

const handlePress = (color) => {
  const { state: next, result } = press(state, color);
  if (result === 'ignored') return;
  state = next;

  if (result === 'wrong') {
    cancelAll();
    light(color, PRESS_FLASH_MS, { sound: false });
    gameOver();
    return;
  }

  light(color, PRESS_FLASH_MS);
  render();

  if (result === 'complete') {
    el.board.classList.add('is-cleared');
    later(PRESS_FLASH_MS + 60, () => audio.success());
    later(NEXT_ROUND_MS, () => {
      el.board.classList.remove('is-cleared');
      state = nextRound(state);
      render();
      playback();
    });
  }
};

const toggleMute = () => {
  audio.muted = !audio.muted;
  store.setMuted(audio.muted);
  renderMute();
};

/* ---------- entrada ---------- */

el.pads.forEach((pad, color) => {
  // pointerdown: resposta imediata ao toque/mouse, sem atraso de "click"
  pad.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    handlePress(color);
  });
  // click com detail === 0 vem do teclado (Enter/Espaço no botão focado)
  pad.addEventListener('click', (e) => {
    if (e.detail === 0) handlePress(color);
  });
});

el.play.addEventListener('click', start);
el.again.addEventListener('click', start);
el.mute.addEventListener('click', toggleMute);

document.addEventListener('keydown', (e) => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  const key = e.key.toLowerCase();

  if (key in KEY_TO_COLOR) {
    e.preventDefault();
    handlePress(KEY_TO_COLOR[key]);
    return;
  }
  if (key === 'm') {
    toggleMute();
    return;
  }
  // Enter/Espaço em um botão focado já disparam o próprio clique
  if ((key === 'enter' || key === ' ') && !(e.target instanceof HTMLButtonElement)) {
    if (state.phase === 'idle' || state.phase === 'over') {
      e.preventDefault();
      start();
    }
  }
});

/* ---------- init ---------- */

el.board.tabIndex = -1;
renderMute();
render();
showScreen(el.startScreen);
