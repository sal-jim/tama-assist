export type Activity = 'idle' | 'feeding' | 'playing' | 'cleaning' | 'resting' | 'focused';

export type TamaStats = {
  hunger: number;
  energy: number;
  mood: number;
  cleanliness: number;
  age: number;
  poopCount: number;
  isAlive: boolean;
  activity: Activity;
  activityTicks: number;
  lastAction?: string;
};

export type TamaAction = 'feed' | 'play' | 'clean' | 'rest' | 'focus';

const clamp = (value: number) => Math.max(0, Math.min(100, value));
const clampPoop = (value: number) => Math.max(0, Math.min(4, value));

export const defaultStats: TamaStats = {
  hunger: 80,
  energy: 80,
  mood: 80,
  cleanliness: 80,
  age: 0,
  poopCount: 0,
  isAlive: true,
  activity: 'idle',
  activityTicks: 0
};

const moodShift = (stats: TamaStats) => {
  const baseline = (stats.hunger + stats.energy + stats.cleanliness) / 3;
  const poopPenalty = stats.poopCount * 1;
  if (baseline >= 70) return 2;
  if (baseline >= 50) return 0;
  if (baseline >= 30) return -2;
  return -4 - poopPenalty;
};

export const tick = (stats: TamaStats): TamaStats => {
  if (!stats.isAlive) return stats;
  const activity = stats.activity;
  const activityTicks = Math.max(0, stats.activityTicks - 1);
  const nextActivity: Activity = activityTicks === 0 ? 'idle' : activity;

  let hungerDelta = -2;
  let energyDelta = -2;
  let cleanDelta = -1;
  let moodDelta = -1;

  if (activity === 'resting') {
    hungerDelta = -1;
    energyDelta = 4;
    moodDelta = 1;
  }

  if (activity === 'playing') {
    hungerDelta = -3;
    energyDelta = -3;
    cleanDelta = -2;
    moodDelta = 3;
  }

  if (activity === 'focused') {
    hungerDelta = -3;
    energyDelta = -3;
    moodDelta = -2;
  }

  if (activity === 'feeding') {
    hungerDelta = 6;
    moodDelta = 1;
  }

  if (activity === 'cleaning') {
    cleanDelta = 6;
    moodDelta = 1;
  }

  const nextCleanliness = clamp(stats.cleanliness + cleanDelta);
  const shouldPoop =
    nextCleanliness < 40 && stats.activity !== 'cleaning' && stats.age % 5 === 0;
  const poopCount = clampPoop(shouldPoop ? stats.poopCount + 1 : stats.poopCount);
  const nextHunger = clamp(stats.hunger + hungerDelta);
  const mood = clamp(stats.mood + moodDelta + moodShift({ ...stats, poopCount }));
  const isAlive = nextHunger > 0;

  return {
    ...stats,
    hunger: nextHunger,
    energy: clamp(stats.energy + energyDelta),
    cleanliness: nextCleanliness,
    mood,
    age: stats.age + 1,
    poopCount,
    isAlive,
    activity: isAlive ? nextActivity : 'idle',
    activityTicks: isAlive ? activityTicks : 0
  };
};

const withActivity = (
  stats: TamaStats,
  activity: Activity,
  activityTicks: number,
  deltas: Partial<Omit<TamaStats, 'activity' | 'activityTicks' | 'age' | 'poopCount'>>,
  overrides: Partial<Pick<TamaStats, 'poopCount'>> = {}
): TamaStats => {
  const next = {
    ...stats,
    activity,
    activityTicks,
    hunger: clamp(stats.hunger + (deltas.hunger ?? 0)),
    energy: clamp(stats.energy + (deltas.energy ?? 0)),
    mood: clamp(stats.mood + (deltas.mood ?? 0)),
    cleanliness: clamp(stats.cleanliness + (deltas.cleanliness ?? 0)),
    poopCount: clampPoop(overrides.poopCount ?? stats.poopCount),
    lastAction: activity
  };
  if (next.hunger <= 0) {
    return { ...next, hunger: 0, isAlive: false, activity: 'idle', activityTicks: 0 };
  }
  return next;
};

export const applyAction = (stats: TamaStats, action: TamaAction): TamaStats => {
  if (!stats.isAlive) return stats;
  switch (action) {
    case 'feed':
      return withActivity(stats, 'feeding', 1, { hunger: 18, mood: 2 });
    case 'play':
      return withActivity(stats, 'playing', 2, { mood: 8, energy: -6, hunger: -4, cleanliness: -3 });
    case 'clean':
      return withActivity(stats, 'cleaning', 1, { cleanliness: 18, mood: 2 }, { poopCount: 0 });
    case 'rest':
      return withActivity(stats, 'resting', 3, { energy: 8, mood: 2, hunger: -2 });
    case 'focus':
      return withActivity(stats, 'focused', 3, { mood: -1, energy: -4, hunger: -2 });
    default:
      return stats;
  }
};

export const moodLabel = (mood: number) => {
  if (mood > 80) return 'Radiant';
  if (mood > 60) return 'Upbeat';
  if (mood > 40) return 'Focused';
  if (mood > 20) return 'Tired';
  return 'Crumpled';
};
