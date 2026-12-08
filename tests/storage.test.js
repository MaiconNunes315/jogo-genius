import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStore } from '../src/storage.js';

const memory = () => {
  const data = new Map();
  return {
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => data.set(k, String(v)),
    data,
  };
};

const broken = {
  getItem() { throw new Error('SecurityError'); },
  setItem() { throw new Error('QuotaExceeded'); },
};

test('recorde começa em 0', () => {
  assert.equal(createStore(memory()).getBest(), 0);
});

test('saveScore grava só quando supera o recorde', () => {
  const backend = memory();
  const store = createStore(backend);
  assert.equal(store.saveScore(5), true);
  assert.equal(store.getBest(), 5);
  assert.equal(store.saveScore(3), false);
  assert.equal(store.saveScore(5), false);
  assert.equal(store.getBest(), 5);
  assert.equal(backend.data.get('genius:best'), '5');
});

test('valores corrompidos viram 0', () => {
  const backend = memory();
  backend.setItem('genius:best', 'abc');
  assert.equal(createStore(backend).getBest(), 0);
  backend.setItem('genius:best', '-7');
  assert.equal(createStore(backend).getBest(), 0);
});

test('preferência de som é persistida (padrão: ligado)', () => {
  const store = createStore(memory());
  assert.equal(store.getMuted(), false);
  store.setMuted(true);
  assert.equal(store.getMuted(), true);
});

test('storage indisponível não quebra o jogo', () => {
  const store = createStore(broken);
  assert.equal(store.getBest(), 0);
  assert.equal(store.saveScore(4), true);
  assert.equal(store.getBest(), 4, 'mantém em memória');
  store.setMuted(true);
  assert.equal(store.getMuted(), true);
});

test('sem backend algum (null) também funciona', () => {
  const store = createStore(null);
  assert.equal(store.saveScore(2), true);
  assert.equal(store.getBest(), 2);
});
