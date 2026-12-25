import { describe, expect, it } from 'vitest';
import {
  createEmptyAchievements,
  createEmptyUpgrades,
  createInitialState,
} from '../src/game/engine';
import {
  calculateOfflineProgress,
  CURRENT_SAVE_VERSION,
  deserializeSaveData,
  exportSaveString,
  importSaveString,
  loadFromStorage,
  MAX_OFFLINE_SECONDS,
  migrateSaveData,
  SAVE_KEY,
  saveToStorage,
  serializeSaveData,
} from '../src/game/save';

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
  };
}

describe('セーブデータの保存と復元', () => {
  it('シリアライズとデシリアライズでトロフィー・実績・統計を含めて一致する', () => {
    const base = createInitialState();
    const state = {
      ...base,
      points: 1234.5,
      totalPoints: 500_000,
      runTotalPoints: 50_000,
      totalClicks: 42,
      medals: 3,
      prestigeCount: 1,
      saleClicks: 4,
      offlineReturns: 2,
      feverRemainingSeconds: 15,
      clickBoostRemainingSeconds: 300,
      buildings: { ...base.buildings, wiki: 5, shelf: 2, chair: 1 },
      upgrades: { ...base.upgrades, click_mash: true },
      achievements: { ...base.achievements, first_clear: true, first_prestige: true },
    };

    const json = serializeSaveData(state, 1_700_000_000_000);
    const restored = deserializeSaveData(json);

    expect(restored).not.toBeNull();
    expect(restored?.version).toBe(CURRENT_SAVE_VERSION);
    expect(restored?.savedAt).toBe(1_700_000_000_000);
    expect(restored?.state).toEqual(state);
  });

  it('エクスポートしたBase64文字列をインポートすると同じ状態に戻る', () => {
    const base = createInitialState();
    const state = {
      ...base,
      points: 999,
      totalPoints: 1500,
      runTotalPoints: 1500,
      totalClicks: 100,
      medals: 2,
      buildings: { ...base.buildings, wiki: 10, shelf: 3 },
      upgrades: { ...base.upgrades, wiki_bookmark: true },
      achievements: { ...base.achievements, first_clear: true },
    };

    const exported = exportSaveString(state, 1_700_000_123_456);
    const imported = importSaveString(exported);

    expect(imported).not.toBeNull();
    expect(imported?.state).toEqual(state);
  });

  it('ストレージへの保存と読み込みが機能し、オフライン復帰回数が加算される', () => {
    const storage = createMemoryStorage();
    const base = createInitialState();
    const state = {
      ...base,
      points: 50,
      totalPoints: 50,
      runTotalPoints: 50,
      buildings: { ...base.buildings, shelf: 1 }, // 1 pt/秒
    };

    const saved = saveToStorage(state, 1_000_000, storage);
    expect(saved).toBe(true);
    expect(storage.getItem(SAVE_KEY)).not.toBeNull();

    // 100秒後に読み込み（1 pt/秒 × 100秒 × 50% = +50 pt）
    const loaded = loadFromStorage(1_100_000, storage);
    expect(loaded).not.toBeNull();
    expect(loaded?.offlineGained).toBeCloseTo(50);
    expect(loaded?.state.points).toBeCloseTo(100);
    expect(loaded?.state.totalPoints).toBeCloseTo(100);
    expect(loaded?.state.runTotalPoints).toBeCloseTo(100);
    expect(loaded?.state.offlineReturns).toBe(1);
  });
});

describe('マイグレーション (migrateSaveData)', () => {
  it('version 2（フェーズ3形式）を version 3 へマイグレーションできる', () => {
    const v2Save = {
      version: 2,
      savedAt: 1_700_000_000_000,
      state: {
        points: 1200,
        totalPoints: 4000,
        totalClicks: 80,
        buildings: {
          wiki: 10,
          shelf: 2,
          chair: 0,
          monitor: 0,
          auto_player: 0,
          ai: 0,
          time_room: 0,
          parallel: 0,
        },
        upgrades: {
          ...createEmptyUpgrades(),
          wiki_bookmark: true,
        },
      },
    };

    const migrated = migrateSaveData(v2Save);
    expect(migrated).not.toBeNull();
    expect(migrated?.version).toBe(5);
    expect(migrated?.state.runTotalPoints).toBe(4000);
    expect(migrated?.state.medals).toBe(0);
    expect(migrated?.state.prestigeCount).toBe(0);
    expect(migrated?.state.feverRemainingSeconds).toBe(0);
    expect(migrated?.state.clickBoostRemainingSeconds).toBe(0);
    expect(migrated?.state.upgrades.wiki_bookmark).toBe(true);
    expect(migrated?.state.achievements).toEqual(createEmptyAchievements());
  });

  it('version 3/4（旧trophies形式）を version 5（medals）へマイグレーションでき、購入済みアップグレードも引き継ぐ', () => {
    const v4Save = {
      version: 4,
      savedAt: 1_700_000_000_000,
      state: {
        points: 100,
        totalPoints: 2_000_000,
        runTotalPoints: 500_000,
        totalClicks: 200,
        trophies: 5,
        prestigeCount: 1,
        saleClicks: 3,
        offlineReturns: 1,
        feverRemainingSeconds: 10,
        clickBoostRemainingSeconds: 200,
        buildings: {
          wiki: 5,
          shelf: 2,
          chair: 0,
          monitor: 0,
          auto_player: 0,
          ai: 0,
          time_room: 0,
          parallel: 0,
        },
        upgrades: {
          click_mash: true,
          wiki_bookmark: true,
        },
        achievements: {
          ...createEmptyAchievements(),
          first_clear: true,
          first_prestige: true,
        },
      },
    };

    const migrated = migrateSaveData(v4Save);
    expect(migrated).not.toBeNull();
    expect(migrated?.version).toBe(5);
    expect(migrated?.state.medals).toBe(5);
    expect(migrated?.state.feverRemainingSeconds).toBe(10);
    expect(migrated?.state.clickBoostRemainingSeconds).toBe(200);
    expect(migrated?.state.upgrades.click_mash).toBe(true);
    expect(migrated?.state.upgrades.wiki_bookmark).toBe(true);
    expect(migrated?.state.upgrades.new_game_ban).toBe(false);
  });

  it('version 1（フェーズ2形式）を version 3 へマイグレーションできる', () => {
    const v1Save = {
      version: 1,
      savedAt: 1_700_000_000_000,
      state: {
        points: 300,
        totalPoints: 800,
        totalClicks: 55,
        buildings: {
          wiki: 5,
          shelf: 2,
          chair: 0,
        },
      },
    };

    const migrated = migrateSaveData(v1Save);
    expect(migrated).not.toBeNull();
    expect(migrated?.version).toBe(5);
    expect(migrated?.state.medals).toBe(0);
    expect(migrated?.state.runTotalPoints).toBe(800);
    expect(migrated?.state.upgrades).toEqual(createEmptyUpgrades());
    expect(migrated?.state.achievements).toEqual(createEmptyAchievements());
  });

  it('version 0（またはversion未設定）のデータを最新version 3に変換できる', () => {
    const legacy = {
      version: 0,
      savedAt: 1_700_000_000_000,
      points: 100,
      totalPoints: 250,
      totalClicks: 20,
      buildings: { wiki: 2, shelf: 1 },
    };

    const migrated = migrateSaveData(legacy);
    expect(migrated).not.toBeNull();
    expect(migrated?.version).toBe(5);
    expect(migrated?.state.buildings.wiki).toBe(2);
    expect(migrated?.state.medals).toBe(0);
  });

  it('未対応の未来バージョンは拒否する', () => {
    const future = {
      version: 99,
      savedAt: 1_700_000_000_000,
      state: createInitialState(),
    };

    expect(migrateSaveData(future)).toBeNull();
  });
});

describe('オフライン進行 (calculateOfflineProgress)', () => {
  it('経過時間 × 消化速度 × 50% が加算される', () => {
    const base = createInitialState();
    const state = {
      ...base,
      buildings: { ...base.buildings, shelf: 2, chair: 1 }, // 2 + 8 = 10 pt/秒
    };

    const result = calculateOfflineProgress(state, 1_000_000, 1_060_000);
    expect(result.elapsedSeconds).toBe(60);
    expect(result.gained).toBeCloseTo(300);
    expect(result.nextState.points).toBeCloseTo(300);
    expect(result.nextState.totalPoints).toBeCloseTo(300);
    expect(result.nextState.runTotalPoints).toBeCloseTo(300);
  });

  it('上限8時間（28,800秒）を超えて経過しても8時間分で打ち止めになる', () => {
    const base = createInitialState();
    const state = {
      ...base,
      buildings: { ...base.buildings, shelf: 1 }, // 1 pt/秒
    };

    const savedAt = 1_000_000;
    const now = savedAt + 24 * 60 * 60 * 1000;
    const result = calculateOfflineProgress(state, savedAt, now);

    expect(result.elapsedSeconds).toBe(MAX_OFFLINE_SECONDS);
    expect(result.gained).toBe(MAX_OFFLINE_SECONDS * 1 * 0.5);
  });

  it('経過時間が0以下または消化速度0の場合は獲得0', () => {
    const base = createInitialState();
    const state = {
      ...base,
      buildings: { ...base.buildings, shelf: 1 },
    };

    const sameTime = calculateOfflineProgress(state, 1000, 1000);
    expect(sameTime.gained).toBe(0);
    expect(sameTime.nextState).toBe(state);
  });
});

describe('不正データの拒否', () => {
  it('壊れたBase64やJSONを拒否する', () => {
    expect(importSaveString('')).toBeNull();
    expect(importSaveString('!!!not-base64!!!')).toBeNull();
    expect(deserializeSaveData('{invalid json')).toBeNull();
  });

  it('負の数値や小数の設備数・不正なアップグレード値を拒否する', () => {
    const base = createInitialState();

    const negativePoints = JSON.stringify({
      version: 5,
      savedAt: 1000,
      state: { ...base, points: -10 },
    });
    expect(deserializeSaveData(negativePoints)).toBeNull();

    const floatBuilding = JSON.stringify({
      version: 5,
      savedAt: 1000,
      state: {
        ...base,
        buildings: { ...base.buildings, wiki: 1.5 },
      },
    });
    expect(deserializeSaveData(floatBuilding)).toBeNull();

    const invalidUpgrade = JSON.stringify({
      version: 5,
      savedAt: 1000,
      state: {
        ...base,
        upgrades: { ...base.upgrades, click_mash: 'yes' },
      },
    });
    expect(deserializeSaveData(invalidUpgrade)).toBeNull();
  });
});
