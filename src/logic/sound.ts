export type SfxName = 'feed' | 'play' | 'clean' | 'rest' | 'focus' | 'hatch' | 'scene';

type Tone = {
  freq: number;
  duration: number;
  type?: 'sine' | 'square' | 'triangle' | 'sawtooth';
  gain?: number;
  slide?: number;
};

type WebkitWindow = Window & { webkitAudioContext?: typeof AudioContext };

let audioContext: AudioContext | null = null;
const audioCache = new Map<SfxName, HTMLAudioElement>();

const FILE_SFX: Record<SfxName, string> = {
  feed: '/sfx/feed.ogg',
  play: '/sfx/play.ogg',
  clean: '/sfx/clean.ogg',
  rest: '/sfx/rest.mp3',
  focus: '/sfx/focus.mp3',
  hatch: '/sfx/hatch.ogg',
  scene: '/sfx/scene.ogg'
};

const getContext = () => {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || (window as WebkitWindow).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!audioContext) {
    audioContext = new AudioCtx();
  }
  if (audioContext.state === 'suspended') {
    void audioContext.resume().catch(() => undefined);
  }
  return audioContext;
};

const playSequence = (ctx: AudioContext, tones: Tone[]) => {
  let cursor = ctx.currentTime;
  tones.forEach((tone) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const peak = tone.gain ?? 0.12;
    const end = cursor + tone.duration;
    const slideTo = tone.slide ?? tone.freq;

    osc.type = tone.type ?? 'sine';
    osc.frequency.setValueAtTime(tone.freq, cursor);
    osc.frequency.linearRampToValueAtTime(slideTo, end);

    gain.gain.setValueAtTime(0.0001, cursor);
    gain.gain.linearRampToValueAtTime(peak, cursor + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, end + 0.04);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(cursor);
    osc.stop(end + 0.05);

    cursor = end + 0.04;
  });
};

const SFX: Record<SfxName, Tone[]> = {
  feed: [
    { freq: 420, duration: 0.12, type: 'triangle', gain: 0.11 },
    { freq: 520, duration: 0.1, type: 'triangle', gain: 0.09 }
  ],
  play: [
    { freq: 360, duration: 0.1, type: 'square', gain: 0.08 },
    { freq: 520, duration: 0.1, type: 'square', gain: 0.08 },
    { freq: 680, duration: 0.12, type: 'square', gain: 0.08 }
  ],
  clean: [
    { freq: 520, duration: 0.08, type: 'sine', gain: 0.07 },
    { freq: 640, duration: 0.08, type: 'sine', gain: 0.07 },
    { freq: 760, duration: 0.08, type: 'sine', gain: 0.07 }
  ],
  rest: [{ freq: 180, duration: 0.28, type: 'sine', gain: 0.1, slide: 140 }],
  focus: [
    { freq: 480, duration: 0.12, type: 'triangle', gain: 0.07 },
    { freq: 320, duration: 0.12, type: 'triangle', gain: 0.07 }
  ],
  hatch: [
    { freq: 240, duration: 0.12, type: 'sine', gain: 0.1, slide: 320 },
    { freq: 320, duration: 0.12, type: 'sine', gain: 0.1, slide: 520 },
    { freq: 520, duration: 0.16, type: 'sine', gain: 0.11, slide: 640 }
  ],
  scene: [{ freq: 260, duration: 0.08, type: 'square', gain: 0.06, slide: 220 }]
};

export const playSfx = (name: SfxName) => {
  if (typeof Audio !== 'undefined') {
    const src = FILE_SFX[name];
    if (src) {
      let base = audioCache.get(name);
      if (!base) {
        base = new Audio(src);
        base.preload = 'auto';
        audioCache.set(name, base);
      }
      const node = base.cloneNode(true) as HTMLAudioElement;
      node.volume = 0.6;
      void node.play().catch(() => undefined);
      return;
    }
  }
  const ctx = getContext();
  if (!ctx) return;
  const tones = SFX[name];
  if (!tones) return;
  playSequence(ctx, tones);
};
