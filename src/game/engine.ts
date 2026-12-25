import { BUILDING_MAP, BUILDINGS, COST_GROWTH_RATE, type BuildingId } from './data';

export interface GameState {
  points: number;
  totalPoints: number;
  totalClicks: number;
  buildings: Record<BuildingId, number>;
}

/** ゲームの初期状態を生成する */
export function createInitialState(): GameState {
  return {
    points: 0,
    totalPoints: 0,
    totalClicks: 0,
    buildings: {
      wiki: 0,
      shelf: 0,
      chair: 0,
    },
  };
}

/** 指定した設備の次回購入コストを計算する */
export function getBuildingCost(buildingId: BuildingId, owned: number): number {
  const def = BUILDING_MAP[buildingId];
  const safeOwned = Math.max(0, Math.floor(owned));
  return Math.ceil(def.baseCost * Math.pow(COST_GROWTH_RATE, safeOwned));
}

/** 指定した設備の合計生産量（/秒）を計算する */
export function getBuildingProduction(buildingId: BuildingId, owned: number): number {
  const def = BUILDING_MAP[buildingId];
  const safeOwned = Math.max(0, Math.floor(owned));
  return def.baseProduction * safeOwned;
}

/** 全設備の合計生産量（/秒）を計算する */
export function getTotalProductionPerSecond(state: GameState): number {
  return BUILDINGS.reduce((sum, def) => {
    const owned = state.buildings[def.id] ?? 0;
    return sum + getBuildingProduction(def.id, owned);
  }, 0);
}

/** 設備が購入可能かどうかを判定する */
export function canBuyBuilding(state: GameState, buildingId: BuildingId): boolean {
  const owned = state.buildings[buildingId] ?? 0;
  return state.points >= getBuildingCost(buildingId, owned);
}

/** 「ゲームをプレイ」クリック時の状態更新 */
export function clickGame(state: GameState): GameState {
  return {
    ...state,
    points: state.points + 1,
    totalPoints: state.totalPoints + 1,
    totalClicks: state.totalClicks + 1,
  };
}

/** 設備を購入した後の状態を返す（購入不可なら元の状態を返す） */
export function buyBuilding(state: GameState, buildingId: BuildingId): GameState {
  const owned = state.buildings[buildingId] ?? 0;
  const cost = getBuildingCost(buildingId, owned);

  if (state.points < cost) {
    return state;
  }

  return {
    ...state,
    points: state.points - cost,
    buildings: {
      ...state.buildings,
      [buildingId]: owned + 1,
    },
  };
}

/** 経過時間（秒）に応じた自動生産を加算する */
export function tickGame(state: GameState, elapsedSeconds: number): GameState {
  if (elapsedSeconds <= 0 || !Number.isFinite(elapsedSeconds)) {
    return state;
  }

  const productionPerSecond = getTotalProductionPerSecond(state);
  if (productionPerSecond <= 0) {
    return state;
  }

  const gained = productionPerSecond * elapsedSeconds;
  return {
    ...state,
    points: state.points + gained,
    totalPoints: state.totalPoints + gained,
  };
}
