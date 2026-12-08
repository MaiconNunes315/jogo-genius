/**
 * Sons do Genius via Web Audio API (sem arquivos de áudio).
 * O AudioContext só é criado após um gesto do usuário (política dos navegadores).
 */
// Frequências inspiradas no brinquedo original (verde, vermelho, amarelo, azul).
const FREQUENCIES = [415.3, 310.0, 252.0, 209.0];

export const createAudio = ({ muted = false } = {}) => {
  let ctx = null;
  let isMuted = muted;

  const context = () => {
    if (ctx) return ctx;
    const Ctor = globalThis.AudioContext ?? globalThis.webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
    return ctx;
  };

  const play = ({ freq, type = 'triangle', ms, volume = 0.22, slideTo }) => {
    if (isMuted) return;
    const ac = context();
    if (!ac) return;
    if (ac.state === 'suspended') ac.resume();

    const now = ac.currentTime;
    const dur = ms / 1000;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);

    // envelope curto evita estalos no início/fim
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gain.gain.setValueAtTime(volume, now + Math.max(0.02, dur - 0.05));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(gain).connect(ac.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  };

  return {
    /** Destrava o áudio; chame dentro de um handler de clique/tecla. */
    unlock: () => {
      const ac = context();
      if (ac?.state === 'suspended') ac.resume();
    },
    tone: (color, ms = 300) => play({ freq: FREQUENCIES[color], ms }),
    error: () => play({ freq: 160, slideTo: 55, type: 'sawtooth', ms: 650, volume: 0.18 }),
    success: () => {
      play({ freq: 660, ms: 90, volume: 0.12 });
      setTimeout(() => play({ freq: 880, ms: 120, volume: 0.12 }), 90);
    },
    get muted() {
      return isMuted;
    },
    set muted(value) {
      isMuted = Boolean(value);
    },
  };
};
