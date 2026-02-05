export type DayPhase = 'morning' | 'afternoon' | 'evening' | 'night';
export type SceneId = 'home' | 'kitchen' | 'bathroom' | 'yard';

const AFTERNOON_TIME: [number, number] = [12, 17];
const EVENING_TIME: [number, number] = [17, 20];
const NIGHT_TIME: [number, number] = [20, 6];

export const sceneLabels: Record<SceneId, string> = {
  home: 'Home',
  kitchen: 'Kitchen',
  bathroom: 'Bathroom',
  yard: 'Yard'
};

export const scenePalettes: Record<
  SceneId,
  {
    ground: string;
    detail: string;
    accent: string;
    prop: string;
  }
> = {
  home: {
    ground: '#d7c4a0',
    detail: '#c1ab84',
    accent: '#f7d18c',
    prop: '#e0a46f'
  },
  kitchen: {
    ground: '#e0d6c4',
    detail: '#cab89a',
    accent: '#f7caa1',
    prop: '#e08f62'
  },
  bathroom: {
    ground: '#cfe1e3',
    detail: '#aac7cd',
    accent: '#a7d7d9',
    prop: '#8ab6c4'
  },
  yard: {
    ground: '#b8d8a6',
    detail: '#8dbb7b',
    accent: '#a8e07e',
    prop: '#6aa86a'
  }
};

export const phasePalettes: Record<
  DayPhase,
  {
    sky: string;
    glow: string;
    haze: string;
    stars: string;
  }
> = {
  morning: {
    sky: '#cbe4ff',
    glow: '#ffd9a8',
    haze: '#f7f1d5',
    stars: 'rgba(255,255,255,0.4)'
  },
  afternoon: {
    sky: '#a7d4ff',
    glow: '#ffe29e',
    haze: '#f7f2d0',
    stars: 'rgba(255,255,255,0.35)'
  },
  evening: {
    sky: '#f5b7a2',
    glow: '#ffd1a6',
    haze: '#f5d3c0',
    stars: 'rgba(255,255,255,0.6)'
  },
  night: {
    sky: '#1c2340',
    glow: '#cfd7ff',
    haze: '#2d355c',
    stars: 'rgba(255,255,255,0.8)'
  }
};

export const getDayPhase = (timestamp: number = Date.now()): DayPhase => {
  const hour = new Date(timestamp).getHours();
  if (hour >= NIGHT_TIME[0] || hour < NIGHT_TIME[1]) return 'night';
  if (hour >= EVENING_TIME[0]) return 'evening';
  if (hour >= AFTERNOON_TIME[0]) return 'afternoon';
  return 'morning';
};
