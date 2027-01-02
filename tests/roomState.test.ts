import { describe, expect, it } from 'vitest';
import {
  AUTO_PLAYER_SPRITE,
  BASE_MONITOR_DESK_SPRITE,
  GAMING_CHAIR_SPRITE,
  HAKU_CLONE_SPRITE,
  HAKU_FLOOR_SPRITE,
  HAKU_SIT_SPRITE,
  HAKU_TAIL_SPRITE,
  HAKU_TEA_SPRITE,
  HAKU_WALK_1_SPRITE,
  HAKU_WALK_2_SPRITE,
  HOLOGRAM_AI_SPRITE,
  SECOND_MONITOR_SPRITE,
  TIME_CLOCK_SPRITE,
  WIKI_POSTER_SPRITE,
} from '../src/components/sprites';
import { createInitialState } from '../src/game/engine';
import {
  getCharacterPose,
  getParallelCloneCount,
  getShelfTierCount,
  getTimeOfDay,
  HAKU_SPEECH_LINES,
  pickSpeechLine,
  pickWalkSpot,
  rollWeather,
  TIME_PHASE_DURATION_MS,
  WALK_SPOTS,
} from '../src/game/roomState';

describe('部屋シーン状態ヘルパー', () => {
  it('所有設備に応じてハクの姿勢が切り替わる', () => {
    const base = createInitialState();
    expect(getCharacterPose(base)).toBe('floor');

    const withChair = {
      ...base,
      buildings: { ...base.buildings, chair: 1 },
    };
    expect(getCharacterPose(withChair)).toBe('chair');

    const withMonitor = {
      ...withChair,
      buildings: { ...withChair.buildings, monitor: 1 },
    };
    expect(getCharacterPose(withMonitor)).toBe('desk');

    const withAuto = {
      ...withMonitor,
      buildings: { ...withMonitor.buildings, auto_player: 1 },
    };
    expect(getCharacterPose(withAuto)).toBe('tea');
  });

  it('専用棚の段数と並行世界の分身数が所持数に応じて増え、上限で止まる', () => {
    expect(getShelfTierCount(0)).toBe(0);
    expect(getShelfTierCount(1)).toBe(1);
    expect(getShelfTierCount(5)).toBe(2);
    expect(getShelfTierCount(15)).toBe(3);
    expect(getShelfTierCount(30)).toBe(4);
    expect(getShelfTierCount(100)).toBe(4);

    expect(getParallelCloneCount(0)).toBe(0);
    expect(getParallelCloneCount(1)).toBe(1);
    expect(getParallelCloneCount(5)).toBe(2);
    expect(getParallelCloneCount(15)).toBe(3);
    expect(getParallelCloneCount(50)).toBe(3);
  });

  it('全スプライト定義の行・列サイズが width / height と一致する', () => {
    const allSprites = [
      HAKU_FLOOR_SPRITE,
      HAKU_SIT_SPRITE,
      HAKU_TAIL_SPRITE,
      HAKU_TEA_SPRITE,
      HAKU_WALK_1_SPRITE,
      HAKU_WALK_2_SPRITE,
      HAKU_CLONE_SPRITE,
      WIKI_POSTER_SPRITE,
      GAMING_CHAIR_SPRITE,
      BASE_MONITOR_DESK_SPRITE,
      SECOND_MONITOR_SPRITE,
      AUTO_PLAYER_SPRITE,
      HOLOGRAM_AI_SPRITE,
      TIME_CLOCK_SPRITE,
    ];

    for (const sprite of allSprites) {
      expect(sprite.rows).toHaveLength(sprite.height);
      for (const row of sprite.rows) {
        expect(row).toHaveLength(sprite.width);
      }
    }
  });

  it('時間帯は2分ごとに朝→昼→夕方→夜で循環し、間隔も注入できる', () => {
    expect(getTimeOfDay(0)).toEqual({ phase: 'morning', stepIndex: 0 });
    expect(getTimeOfDay(TIME_PHASE_DURATION_MS)).toEqual({ phase: 'noon', stepIndex: 1 });
    expect(getTimeOfDay(TIME_PHASE_DURATION_MS * 2)).toEqual({
      phase: 'evening',
      stepIndex: 2,
    });
    expect(getTimeOfDay(TIME_PHASE_DURATION_MS * 3)).toEqual({
      phase: 'night',
      stepIndex: 3,
    });
    expect(getTimeOfDay(TIME_PHASE_DURATION_MS * 4)).toEqual({
      phase: 'morning',
      stepIndex: 4,
    });

    expect(getTimeOfDay(10_000, 5_000)).toEqual({ phase: 'evening', stepIndex: 2 });
  });

  it('天気は乱数に応じて晴れ70%・雨20%・雪10%で抽選される', () => {
    expect(rollWeather(() => 0)).toBe('sunny');
    expect(rollWeather(() => 0.69)).toBe('sunny');
    expect(rollWeather(() => 0.7)).toBe('rain');
    expect(rollWeather(() => 0.89)).toBe('rain');
    expect(rollWeather(() => 0.9)).toBe('snow');
    expect(rollWeather(() => 0.99)).toBe('snow');
  });

  it('散歩の目的地は乱数に応じて選ばれる', () => {
    expect(pickWalkSpot(() => 0)).toEqual(WALK_SPOTS[0]);
    expect(pickWalkSpot(() => 0.99)).toEqual(WALK_SPOTS[WALK_SPOTS.length - 1]);
  });

  it('ハクの吹き出しは各タイミング3パターン以上あり、直前と同じ文言を連続選択しない', () => {
    const triggers = ['purchase', 'achievement', 'prestige', 'sale'] as const;
    for (const trigger of triggers) {
      const lines = HAKU_SPEECH_LINES[trigger];
      expect(lines.length).toBeGreaterThanOrEqual(3);
      const first = lines[0];
      const next = pickSpeechLine(trigger, first, () => 0);
      expect(next).not.toBe(first);
    }
  });
});
