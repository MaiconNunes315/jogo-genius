/**
 * Lógica pura do Genius: sem DOM, sem timers, RNG injetável.
 * Todas as funções devolvem um novo estado (ou o mesmo objeto, se nada mudou).
 *
 * Fases: idle → showing → input → complete → showing … | over
 */

export const COLORS = Object.freeze(['green', 'red', 'yellow', 'blue']);

/** @typedef {'idle'|'showing'|'input'|'complete'|'over'} Phase */
/** @typedef {{ phase: Phase, sequence: number[], step: number, score: number }} GameState */

/** @returns {GameState} */
export const createGame = () => ({ phase: 'idle', sequence: [], step: 0, score: 0 });

/** Converte um número de [0, 1) em índice de cor, tolerando rng fora do intervalo. */
export const randomColor = (rng = Math.random) => {
  const n = Math.floor(rng() * COLORS.length);
  return Math.min(COLORS.length - 1, Math.max(0, n));
};

const isColor = (c) => Number.isInteger(c) && c >= 0 && c < COLORS.length;

/** Inicia (ou reinicia) uma partida com o primeiro passo. */
export const startGame = (_state, rng = Math.random) => ({
  phase: 'showing',
  sequence: [randomColor(rng)],
  step: 0,
  score: 0,
});

/** Fim da exibição da sequência: libera a entrada do jogador. */
export const finishPlayback = (state) =>
  state.phase === 'showing' ? { ...state, phase: 'input', step: 0 } : state;

/**
 * Registra uma jogada.
 * @returns {{ state: GameState, result: 'ignored'|'correct'|'complete'|'wrong' }}
 */
export const press = (state, color) => {
  if (state.phase !== 'input' || !isColor(color)) return { state, result: 'ignored' };

  if (state.sequence[state.step] !== color) {
    return { state: { ...state, phase: 'over' }, result: 'wrong' };
  }

  const step = state.step + 1;
  if (step < state.sequence.length) {
    return { state: { ...state, step }, result: 'correct' };
  }
  return {
    state: { ...state, step, phase: 'complete', score: state.sequence.length },
    result: 'complete',
  };
};

/** Após uma rodada completa, acrescenta uma cor e volta a exibir. */
export const nextRound = (state, rng = Math.random) =>
  state.phase === 'complete'
    ? { ...state, phase: 'showing', step: 0, sequence: [...state.sequence, randomColor(rng)] }
    : state;

const BASE_STEP_MS = 650;
const MIN_STEP_MS = 250;
const SPEEDUP_MS = 25;
const LIT_RATIO = 0.6;

/**
 * Calcula quando cada cor acende/apaga (ms relativos ao início).
 * A cadência acelera a cada rodada, até um mínimo.
 */
export const playbackTimeline = (sequence, round) => {
  if (sequence.length === 0) return { steps: [], total: 0 };
  const interval = Math.max(MIN_STEP_MS, BASE_STEP_MS - (round - 1) * SPEEDUP_MS);
  const lit = Math.round(interval * LIT_RATIO);
  const steps = sequence.map((color, i) => ({ color, start: i * interval, end: i * interval + lit }));
  return { steps, total: steps.at(-1).end };
};
