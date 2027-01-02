import type { GameState } from './engine';

export type CharacterPose = 'floor' | 'chair' | 'desk' | 'tea';

export type TimeOfDay = 'morning' | 'noon' | 'evening' | 'night';

export type WeatherType = 'sunny' | 'rain' | 'snow';

/** 時間帯の切り替え間隔（2分 = 120,000ms、1周8分） */
export const TIME_PHASE_DURATION_MS = 2 * 60 * 1000;

export const TIME_OF_DAY_ORDER: readonly TimeOfDay[] = [
  'morning',
  'noon',
  'evening',
  'night',
] as const;

export interface SkyAppearance {
  label: string;
  emoji: string;
  skyColor: string;
  celestialType: 'sun' | 'moon';
  celestialColor: string;
  celestialY: number;
  showStars: boolean;
  ambientGradient: string;
  blendMode: 'multiply' | 'screen' | 'normal';
}

export const SKY_APPEARANCES: Record<TimeOfDay, SkyAppearance> = {
  morning: {
    label: '朝',
    emoji: '🌅',
    skyColor: '#7dd3fc',
    celestialType: 'sun',
    celestialColor: '#fde047',
    celestialY: 22,
    showStars: false,
    ambientGradient: 'linear-gradient(180deg, rgba(254, 240, 138, 0.07), rgba(253, 186, 116, 0.04))',
    blendMode: 'screen',
  },
  noon: {
    label: '昼',
    emoji: '☀️',
    skyColor: '#38bdf8',
    celestialType: 'sun',
    celestialColor: '#facc15',
    celestialY: 14,
    showStars: false,
    ambientGradient: 'linear-gradient(180deg, rgba(255, 255, 255, 0), rgba(255, 255, 255, 0))',
    blendMode: 'normal',
  },
  evening: {
    label: '夕方',
    emoji: '🌇',
    skyColor: '#fb923c',
    celestialType: 'sun',
    celestialColor: '#ef4444',
    celestialY: 24,
    showStars: false,
    ambientGradient: 'linear-gradient(180deg, rgba(249, 115, 22, 0.24), rgba(124, 45, 18, 0.22))',
    blendMode: 'multiply',
  },
  night: {
    label: '夜',
    emoji: '🌙',
    skyColor: '#0f172a',
    celestialType: 'moon',
    celestialColor: '#fef08a',
    celestialY: 15,
    showStars: true,
    ambientGradient: 'linear-gradient(180deg, rgba(15, 23, 58, 0.44), rgba(10, 15, 35, 0.48))',
    blendMode: 'multiply',
  },
};

export const WEATHER_LABELS: Record<WeatherType, { label: string; emoji: string }> = {
  sunny: { label: '晴れ', emoji: '✨' },
  rain: { label: '雨', emoji: '🌧️' },
  snow: { label: '雪', emoji: '❄️' },
};

/** 時刻から現在の時間帯とステップ番号を計算する */
export function getTimeOfDay(
  nowMs: number,
  intervalMs: number = TIME_PHASE_DURATION_MS,
): { phase: TimeOfDay; stepIndex: number } {
  const safeInterval = Math.max(1, intervalMs);
  const stepIndex = Math.floor(nowMs / safeInterval);
  const index = ((stepIndex % TIME_OF_DAY_ORDER.length) + TIME_OF_DAY_ORDER.length) %
    TIME_OF_DAY_ORDER.length;
  return {
    phase: TIME_OF_DAY_ORDER[index],
    stepIndex,
  };
}

/** 天気を抽選する（晴れ70% / 雨20% / 雪10%） */
export function rollWeather(randomFn: () => number = Math.random): WeatherType {
  const r = Math.min(0.999999, Math.max(0, randomFn()));
  if (r < 0.7) {
    return 'sunny';
  }
  if (r < 0.9) {
    return 'rain';
  }
  return 'snow';
}

/** 所有設備から主人公ハクの姿勢を決定する */
export function getCharacterPose(state: GameState): CharacterPose {
  if (
    state.buildings.auto_player > 0 ||
    state.buildings.ai > 0 ||
    state.buildings.time_room > 0 ||
    state.buildings.parallel > 0
  ) {
    return 'tea';
  }
  if (state.buildings.monitor > 0) {
    return 'desk';
  }
  if (state.buildings.chair > 0) {
    return 'chair';
  }
  return 'floor';
}

/** 積みゲー専用棚の段数（未所持=0, 最大4段）を返す */
export function getShelfTierCount(owned: number): number {
  if (owned <= 0) return 0;
  if (owned < 5) return 1;
  if (owned < 15) return 2;
  if (owned < 30) return 3;
  return 4;
}

/** 並行世界プレイヤーの分身数（未所持=0, 最大3体）を返す */
export function getParallelCloneCount(owned: number): number {
  if (owned <= 0) return 0;
  if (owned < 5) return 1;
  if (owned < 15) return 2;
  return 3;
}

export interface WalkSpot {
  id: 'shelf' | 'window' | 'stack' | 'stretch';
  x: number;
  y: number;
  label: string;
}

export const WALK_SPOTS: readonly WalkSpot[] = [
  { id: 'shelf', x: 170, y: 92, label: '本棚の前' },
  { id: 'window', x: 122, y: 90, label: '窓の外を見る' },
  { id: 'stack', x: 204, y: 102, label: 'クリアの山を眺める' },
  { id: 'stretch', x: 144, y: 100, label: '伸びをする' },
] as const;

/** ランダムに散歩の目的地を選ぶ */
export function pickWalkSpot(randomFn: () => number = Math.random): WalkSpot {
  const index = Math.min(
    WALK_SPOTS.length - 1,
    Math.max(0, Math.floor(randomFn() * WALK_SPOTS.length)),
  );
  return WALK_SPOTS[index];
}

export type SpeechTrigger = 'purchase' | 'achievement' | 'prestige' | 'sale';

export const HAKU_SPEECH_LINES: Record<SpeechTrigger, readonly string[]> = {
  purchase: [
    'また買ったの…？',
    '消化が捗るね',
    '部屋が狭くなってきた',
    '環境が整ってきた！',
  ],
  achievement: [
    'やったね！',
    '山が育ってる',
    'コツコツって大事だね',
  ],
  prestige: [
    '新作ラッシュだ…！',
    '山、リセットだね',
    'また一から積み直しだ！',
  ],
  sale: [
    'セールは正義',
    '積み増し注意！',
    'お得に消化しよう！',
  ],
};

/** 直前と同じ文言を避けて吹き出しセリフを選ぶ */
export function pickSpeechLine(
  trigger: SpeechTrigger,
  lastLine: string | null,
  randomFn: () => number = Math.random,
): string {
  const lines = HAKU_SPEECH_LINES[trigger];
  const candidates =
    lines.length > 1 && lastLine !== null
      ? lines.filter((line) => line !== lastLine)
      : lines;
  const pool = candidates.length > 0 ? candidates : lines;
  const index = Math.min(
    pool.length - 1,
    Math.max(0, Math.floor(randomFn() * pool.length)),
  );
  return pool[index];
}
