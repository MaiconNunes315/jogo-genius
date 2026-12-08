/**
 * Persistência do recorde e da preferência de som.
 * Falhas do localStorage (modo privado, cota, bloqueio) não interrompem o jogo:
 * os valores continuam válidos em memória durante a sessão.
 */
const BEST_KEY = 'genius:best';
const MUTED_KEY = 'genius:muted';

export const createStore = (backend) => {
  const cache = new Map();

  const read = (key) => {
    if (cache.has(key)) return cache.get(key);
    try {
      return backend?.getItem(key) ?? null;
    } catch {
      return null;
    }
  };

  const write = (key, value) => {
    cache.set(key, String(value));
    try {
      backend?.setItem(key, String(value));
    } catch {
      /* mantém só em memória */
    }
  };

  const getBest = () => {
    const n = Number.parseInt(read(BEST_KEY) ?? '0', 10);
    return Number.isFinite(n) && n > 0 ? n : 0;
  };

  /** Salva a pontuação se for recorde. @returns {boolean} true se bateu o recorde */
  const saveScore = (score) => {
    if (score <= getBest()) return false;
    write(BEST_KEY, score);
    return true;
  };

  return {
    getBest,
    saveScore,
    getMuted: () => read(MUTED_KEY) === '1',
    setMuted: (muted) => write(MUTED_KEY, muted ? '1' : '0'),
  };
};
