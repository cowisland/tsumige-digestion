import {
  ACHIEVEMENTS,
  BUILDINGS,
  UPGRADES,
  type AchievementId,
  type BuildingId,
  type UpgradeId,
} from './data';
import {
  createEmptyAchievements,
  createEmptyBuildings,
  createEmptyUpgrades,
  getTotalProductionPerSecond,
  type GameState,
} from './engine';

export const SAVE_KEY = 'tsumige-digestion-save';
export const CURRENT_SAVE_VERSION = 5;
export const OFFLINE_EFFICIENCY = 0.5;
export const MAX_OFFLINE_SECONDS = 8 * 60 * 60; // 8時間

export interface SaveData {
  version: number;
  savedAt: number;
  state: GameState;
}

export interface OfflineProgressResult {
  nextState: GameState;
  gained: number;
  elapsedSeconds: number;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidNonNegativeNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

function isValidNonNegativeInteger(value: unknown): value is number {
  return isValidNonNegativeNumber(value) && Number.isInteger(value);
}

function parseBuildings(raw: unknown): Record<BuildingId, number> | null {
  if (!isPlainObject(raw)) {
    return null;
  }

  const result = createEmptyBuildings();
  for (const def of BUILDINGS) {
    const val = raw[def.id];
    if (val === undefined) {
      result[def.id] = 0;
      continue;
    }
    if (!isValidNonNegativeInteger(val)) {
      return null;
    }
    result[def.id] = val;
  }
  return result;
}

function parseUpgrades(raw: unknown): Record<UpgradeId, boolean> | null {
  if (raw === undefined) {
    return createEmptyUpgrades();
  }
  if (!isPlainObject(raw)) {
    return null;
  }

  const result = createEmptyUpgrades();
  for (const def of UPGRADES) {
    const val = raw[def.id];
    if (val === undefined) {
      result[def.id] = false;
      continue;
    }
    if (typeof val !== 'boolean') {
      return null;
    }
    result[def.id] = val;
  }
  return result;
}

function parseAchievements(raw: unknown): Record<AchievementId, boolean> | null {
  if (raw === undefined) {
    return createEmptyAchievements();
  }
  if (!isPlainObject(raw)) {
    return null;
  }

  const result = createEmptyAchievements();
  for (const def of ACHIEVEMENTS) {
    const val = raw[def.id];
    if (val === undefined) {
      result[def.id] = false;
      continue;
    }
    if (typeof val !== 'boolean') {
      return null;
    }
    result[def.id] = val;
  }
  return result;
}

function parseGameState(raw: unknown, version: number): GameState | null {
  if (!isPlainObject(raw)) {
    return null;
  }

  const {
    points,
    totalPoints,
    runTotalPoints,
    totalClicks,
    medals,
    trophies,
    prestigeCount,
    saleClicks,
    offlineReturns,
    feverRemainingSeconds,
    clickBoostRemainingSeconds,
    buildings,
    upgrades,
    achievements,
  } = raw;

  if (
    !isValidNonNegativeNumber(points) ||
    !isValidNonNegativeNumber(totalPoints) ||
    !isValidNonNegativeInteger(totalClicks)
  ) {
    return null;
  }

  const parsedBuildings = parseBuildings(buildings);
  if (!parsedBuildings) {
    return null;
  }

  if (version >= 2 && upgrades === undefined) {
    return null;
  }
  const parsedUpgrades = parseUpgrades(upgrades);
  if (!parsedUpgrades) {
    return null;
  }

  const rawMedalCount = version >= 5 ? medals : (medals ?? trophies);

  if (version >= 3) {
    if (
      !isValidNonNegativeNumber(runTotalPoints) ||
      !isValidNonNegativeInteger(rawMedalCount) ||
      !isValidNonNegativeInteger(prestigeCount) ||
      !isValidNonNegativeInteger(saleClicks) ||
      !isValidNonNegativeInteger(offlineReturns) ||
      achievements === undefined
    ) {
      return null;
    }
  }

  if (version >= 4) {
    if (
      !isValidNonNegativeNumber(feverRemainingSeconds) ||
      !isValidNonNegativeNumber(clickBoostRemainingSeconds)
    ) {
      return null;
    }
  }

  const parsedAchievements = parseAchievements(achievements);
  if (!parsedAchievements) {
    return null;
  }

  return {
    points,
    totalPoints,
    runTotalPoints: isValidNonNegativeNumber(runTotalPoints) ? runTotalPoints : totalPoints,
    totalClicks,
    medals: isValidNonNegativeInteger(rawMedalCount) ? rawMedalCount : 0,
    prestigeCount: isValidNonNegativeInteger(prestigeCount) ? prestigeCount : 0,
    saleClicks: isValidNonNegativeInteger(saleClicks) ? saleClicks : 0,
    offlineReturns: isValidNonNegativeInteger(offlineReturns) ? offlineReturns : 0,
    feverRemainingSeconds: isValidNonNegativeNumber(feverRemainingSeconds)
      ? feverRemainingSeconds
      : 0,
    clickBoostRemainingSeconds: isValidNonNegativeNumber(clickBoostRemainingSeconds)
      ? clickBoostRemainingSeconds
      : 0,
    buildings: parsedBuildings,
    upgrades: parsedUpgrades,
    achievements: parsedAchievements,
  };
}

/**
 * 読み込んだセーブデータを最新バージョン（v3）へマイグレーションする。
 * 不正なデータや未対応の未来バージョンの場合は null を返す。
 */
export function migrateSaveData(raw: unknown): SaveData | null {
  if (!isPlainObject(raw)) {
    return null;
  }

  const version = raw.version;

  // version 0（または version フィールドがない初期形式）からのマイグレーション
  if (version === undefined || version === 0) {
    const legacyStateSource = isPlainObject(raw.state) ? raw.state : raw;
    const state = parseGameState(legacyStateSource, 0);
    if (!state) {
      return null;
    }
    const savedAt = isValidNonNegativeNumber(raw.savedAt) ? raw.savedAt : Date.now();
    return {
      version: CURRENT_SAVE_VERSION,
      savedAt,
      state,
    };
  }

  if (!isValidNonNegativeInteger(version) || version > CURRENT_SAVE_VERSION) {
    return null;
  }

  if (!isValidNonNegativeNumber(raw.savedAt)) {
    return null;
  }

  const state = parseGameState(raw.state, version);
  if (!state) {
    return null;
  }

  return {
    version: CURRENT_SAVE_VERSION,
    savedAt: raw.savedAt,
    state,
  };
}

/** GameState を JSON 文字列へシリアライズする */
export function serializeSaveData(state: GameState, now: number = Date.now()): string {
  const payload: SaveData = {
    version: CURRENT_SAVE_VERSION,
    savedAt: now,
    state,
  };
  return JSON.stringify(payload);
}

/** JSON 文字列から SaveData を復元・マイグレーションする */
export function deserializeSaveData(json: string): SaveData | null {
  if (typeof json !== 'string' || json.trim() === '') {
    return null;
  }

  try {
    const parsed: unknown = JSON.parse(json);
    return migrateSaveData(parsed);
  } catch {
    return null;
  }
}

function encodeBase64Utf8(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary);
}

function decodeBase64Utf8(encoded: string): string | null {
  try {
    const binary = atob(encoded.trim());
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder().decode(bytes);
  } catch {
    return null;
  }
}

/** エクスポート用の Base64 文字列を生成する */
export function exportSaveString(state: GameState, now: number = Date.now()): string {
  return encodeBase64Utf8(serializeSaveData(state, now));
}

/** インポート用の Base64 文字列を検証・復元する */
export function importSaveString(encoded: string): SaveData | null {
  if (typeof encoded !== 'string' || encoded.trim() === '') {
    return null;
  }

  const json = decodeBase64Utf8(encoded);
  if (json === null) {
    return null;
  }

  return deserializeSaveData(json);
}

/**
 * オフライン進行を計算する。
 * 計算式: min(経過秒数, 8時間) × 消化速度 × 50%
 */
export function calculateOfflineProgress(
  state: GameState,
  savedAt: number,
  now: number,
): OfflineProgressResult {
  if (!Number.isFinite(savedAt) || !Number.isFinite(now) || now <= savedAt) {
    return {
      nextState: state,
      gained: 0,
      elapsedSeconds: 0,
    };
  }

  const rawElapsedSeconds = (now - savedAt) / 1000;
  const elapsedSeconds = Math.min(rawElapsedSeconds, MAX_OFFLINE_SECONDS);
  const speed = getTotalProductionPerSecond(state);

  if (speed <= 0 || elapsedSeconds <= 0) {
    return {
      nextState: state,
      gained: 0,
      elapsedSeconds,
    };
  }

  const gained = speed * elapsedSeconds * OFFLINE_EFFICIENCY;
  return {
    nextState: {
      ...state,
      points: state.points + gained,
      totalPoints: state.totalPoints + gained,
      runTotalPoints: state.runTotalPoints + gained,
      offlineReturns: state.offlineReturns + 1,
    },
    gained,
    elapsedSeconds,
  };
}

/** localStorage に保存する */
export function saveToStorage(
  state: GameState,
  now: number = Date.now(),
  storage: Pick<Storage, 'setItem'> | undefined =
    typeof window !== 'undefined' ? window.localStorage : undefined,
): boolean {
  if (!storage) {
    return false;
  }

  try {
    storage.setItem(SAVE_KEY, serializeSaveData(state, now));
    return true;
  } catch {
    return false;
  }
}

export interface LoadedGameResult {
  state: GameState;
  offlineGained: number;
  offlineSeconds: number;
}

/** localStorage から読み込み、オフライン進行を適用して返す */
export function loadFromStorage(
  now: number = Date.now(),
  storage: Pick<Storage, 'getItem'> | undefined =
    typeof window !== 'undefined' ? window.localStorage : undefined,
): LoadedGameResult | null {
  if (!storage) {
    return null;
  }

  try {
    const raw = storage.getItem(SAVE_KEY);
    if (!raw) {
      return null;
    }

    const saveData = deserializeSaveData(raw);
    if (!saveData) {
      return null;
    }

    const offline = calculateOfflineProgress(saveData.state, saveData.savedAt, now);
    return {
      state: offline.nextState,
      offlineGained: offline.gained,
      offlineSeconds: offline.elapsedSeconds,
    };
  } catch {
    return null;
  }
}

/** localStorage のセーブデータを削除する */
export function clearStorage(
  storage: Pick<Storage, 'removeItem'> | undefined =
    typeof window !== 'undefined' ? window.localStorage : undefined,
): void {
  if (!storage) {
    return;
  }

  try {
    storage.removeItem(SAVE_KEY);
  } catch {
    // ストレージアクセス不可時は無視
  }
}
