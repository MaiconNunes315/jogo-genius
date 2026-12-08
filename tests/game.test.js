import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  COLORS,
  createGame,
  startGame,
  finishPlayback,
  press,
  nextRound,
  randomColor,
  playbackTimeline,
} from '../src/game.js';

const seq = (...values) => {
  let i = 0;
  return () => values[i++ % values.length];
};

// rng que devolve exatamente o índice de cor desejado
const pick = (...idx) => seq(...idx.map((n) => (n + 0.5) / COLORS.length));

const inputPhase = (sequence) => ({ phase: 'input', sequence, step: 0, score: sequence.length - 1 });

test('COLORS tem as quatro cores na ordem do tabuleiro', () => {
  assert.deepEqual(COLORS, ['green', 'red', 'yellow', 'blue']);
});

test('createGame começa ocioso e vazio', () => {
  assert.deepEqual(createGame(), { phase: 'idle', sequence: [], step: 0, score: 0 });
});

test('randomColor mapeia o rng para índices 0..3, inclusive nos limites', () => {
  assert.equal(randomColor(() => 0), 0);
  assert.equal(randomColor(() => 0.999999), 3);
  assert.equal(randomColor(() => 1), 3); // rng defeituoso não estoura
  assert.equal(randomColor(() => 0.5), 2);
});

test('startGame cria sequência de 1 passo e entra em exibição', () => {
  const s = startGame(createGame(), pick(1));
  assert.deepEqual(s, { phase: 'showing', sequence: [1], step: 0, score: 0 });
});

test('startGame reinicia uma partida encerrada', () => {
  const over = { phase: 'over', sequence: [0, 1, 2], step: 1, score: 2 };
  const s = startGame(over, pick(3));
  assert.deepEqual(s, { phase: 'showing', sequence: [3], step: 0, score: 0 });
});

test('imutabilidade: funções não alteram o estado recebido', () => {
  const before = inputPhase([0, 1]);
  const snapshot = structuredClone(before);
  press(before, 0);
  press(before, 3);
  nextRound({ ...before, phase: 'complete' }, pick(2));
  assert.deepEqual(before, snapshot);
});

test('finishPlayback libera a entrada só a partir de "showing"', () => {
  const showing = { phase: 'showing', sequence: [2], step: 0, score: 0 };
  assert.equal(finishPlayback(showing).phase, 'input');
  for (const phase of ['idle', 'input', 'complete', 'over']) {
    const s = { phase, sequence: [2], step: 0, score: 0 };
    assert.equal(finishPlayback(s), s);
  }
});

test('bug 1: cliques durante a exibição da sequência são ignorados', () => {
  const showing = { phase: 'showing', sequence: [2, 0], step: 0, score: 1 };
  const { state, result } = press(showing, 2);
  assert.equal(result, 'ignored');
  assert.equal(state, showing);
});

test('cliques em idle, complete e over também são ignorados', () => {
  for (const phase of ['idle', 'complete', 'over']) {
    const s = { phase, sequence: [1], step: 0, score: 0 };
    assert.equal(press(s, 1).result, 'ignored');
  }
});

test('cor inválida é ignorada', () => {
  const s = inputPhase([1]);
  for (const bad of [-1, 4, 1.5, '1', undefined, NaN]) {
    assert.equal(press(s, bad).result, 'ignored');
  }
});

test('acerto parcial avança o passo', () => {
  const { state, result } = press(inputPhase([0, 1, 2]), 0);
  assert.equal(result, 'correct');
  assert.equal(state.step, 1);
  assert.equal(state.phase, 'input');
});

test('acertar o último passo completa a rodada e soma ponto', () => {
  let s = inputPhase([0, 1]);
  s = press(s, 0).state;
  const { state, result } = press(s, 1);
  assert.equal(result, 'complete');
  assert.equal(state.phase, 'complete');
  assert.equal(state.score, 2);
});

test('bug 2: erro encerra o jogo e nada mais é aceito depois', () => {
  const s = inputPhase([0, 1]);
  const wrong = press(s, 3);
  assert.equal(wrong.result, 'wrong');
  assert.equal(wrong.state.phase, 'over');
  assert.equal(wrong.state.score, 1, 'pontuação não é incrementada no erro');

  // tentar "completar" a sequência após o game over não tem efeito
  const after = press(press(wrong.state, 0).state, 1);
  assert.equal(after.result, 'ignored');
  assert.equal(after.state.phase, 'over');
  assert.equal(nextRound(wrong.state, pick(0)), wrong.state);
});

test('erro na sequência de 1 passo também termina com pontuação 0', () => {
  const { state, result } = press(inputPhase([2]), 0);
  assert.equal(result, 'wrong');
  assert.equal(state.score, 0);
});

test('nextRound acrescenta uma cor e volta a exibir', () => {
  const complete = { phase: 'complete', sequence: [0, 1], step: 2, score: 2 };
  const s = nextRound(complete, pick(3));
  assert.deepEqual(s, { phase: 'showing', sequence: [0, 1, 3], step: 0, score: 2 });
});

test('nextRound só age após rodada completa', () => {
  for (const phase of ['idle', 'showing', 'input', 'over']) {
    const s = { phase, sequence: [0], step: 0, score: 0 };
    assert.equal(nextRound(s, pick(1)), s);
  }
});

test('partida completa de 3 rodadas', () => {
  let s = startGame(createGame(), pick(0, 1, 2));
  for (let round = 1; round <= 3; round++) {
    s = finishPlayback(s);
    let r;
    for (const c of s.sequence) ({ state: s, result: r } = press(s, c));
    assert.equal(r, 'complete');
    s = nextRound(s, pick([0, 1, 2][round % 3]));
  }
  assert.equal(s.score, 3);
  assert.equal(s.sequence.length, 4);
});

test('playbackTimeline gera janelas sem sobreposição, em ordem', () => {
  const t = playbackTimeline([0, 3, 1], 1);
  assert.equal(t.steps.length, 3);
  assert.deepEqual(t.steps.map((x) => x.color), [0, 3, 1]);
  for (let i = 0; i < t.steps.length; i++) {
    const { start, end } = t.steps[i];
    assert.ok(end > start);
    if (i > 0) assert.ok(start > t.steps[i - 1].end);
  }
  assert.ok(t.total >= t.steps.at(-1).end);
});

test('playbackTimeline acelera com a rodada e respeita um mínimo', () => {
  const slow = playbackTimeline([0, 1], 1);
  const fast = playbackTimeline([0, 1], 15);
  const step = (t) => t.steps[1].start - t.steps[0].start;
  assert.ok(step(fast) < step(slow));
  const fastest = playbackTimeline([0, 1], 1000);
  assert.ok(step(fastest) >= 250);
});

test('playbackTimeline de sequência vazia', () => {
  assert.deepEqual(playbackTimeline([], 1), { steps: [], total: 0 });
});
