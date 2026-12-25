import {
  BUILDING_MAP,
  BUILDINGS,
  COST_GROWTH_RATE,
  MILESTONE_THRESHOLDS,
  UPGRADE_MAP,
  UPGRADES,
  type BuildingId,
  type UpgradeId,
} from './data';

export type BuyAmount = 1 | 10;

export interface GameState {
  points: number;
  totalPoints: number;
  totalClicks: number;
  buildings: Record<BuildingId, number>;
  upgrades: Record<UpgradeId, boolean>;
}

/** 初期の設備所持数マップを生成する */
export function createEmptyBuildings(): Record<BuildingId, number> {
  return BUILDINGS.reduce(
    (acc, def) => {
      acc[def.id] = 0;
      return acc;
    },
    {} as Record<BuildingId, number>,
  );
}

/** 初期のアップグレード購入状態マップを生成する */
export function createEmptyUpgrades(): Record<UpgradeId, boolean> {
  return UPGRADES.reduce(
    (acc, def) => {
      acc[def.id] = false;
      return acc;
    },
    {} as Record<UpgradeId, boolean>,
  );
}

/** ゲームの初期状態を生成する */
export function createInitialState(): GameState {
  return {
    points: 0,
    totalPoints: 0,
    totalClicks: 0,
    buildings: createEmptyBuildings(),
    upgrades: createEmptyUpgrades(),
  };
}

/** 設備が解放済み（名前・フレーバー表示対象）かどうかを判定する */
export function isBuildingUnlocked(state: GameState, buildingId: BuildingId): boolean {
  const def = BUILDING_MAP[buildingId];
  const owned = state.buildings[buildingId] ?? 0;
  return owned > 0 || state.totalPoints >= def.baseCost / 2;
}

/** 指定した設備の次回1台購入コストを計算する */
export function getBuildingCost(buildingId: BuildingId, owned: number): number {
  const def = BUILDING_MAP[buildingId];
  const safeOwned = Math.max(0, Math.floor(owned));
  return Math.ceil(def.baseCost * Math.pow(COST_GROWTH_RATE, safeOwned));
}

/**
 * 指定した設備を複数台まとめ買いする場合の合計コストを等比数列で計算する。
 * 合計 = ceil(baseCost * r^owned * (r^amount - 1) / (r - 1))
 */
export function getBulkBuildingCost(
  buildingId: BuildingId,
  owned: number,
  amount: BuyAmount,
): number {
  if (amount <= 1) {
    return getBuildingCost(buildingId, owned);
  }
  const def = BUILDING_MAP[buildingId];
  const safeOwned = Math.max(0, Math.floor(owned));
  const firstTerm = def.baseCost * Math.pow(COST_GROWTH_RATE, safeOwned);
  const sum =
    (firstTerm * (Math.pow(COST_GROWTH_RATE, amount) - 1)) / (COST_GROWTH_RATE - 1);
  return Math.ceil(sum);
}

/** 所持数に応じたマイルストーン倍率（10 / 25 / 50 / 100 で各 ×2）を計算する */
export function getMilestoneMultiplier(owned: number): number {
  const safeOwned = Math.max(0, Math.floor(owned));
  let reached = 0;
  for (const threshold of MILESTONE_THRESHOLDS) {
    if (safeOwned >= threshold) {
      reached += 1;
    }
  }
  return Math.pow(2, reached);
}

/** 次のマイルストーンまでの情報を返す（全達成時は null） */
export function getNextMilestone(
  owned: number,
): { target: number; remaining: number } | null {
  const safeOwned = Math.max(0, Math.floor(owned));
  for (const threshold of MILESTONE_THRESHOLDS) {
    if (safeOwned < threshold) {
      return {
        target: threshold,
        remaining: threshold - safeOwned,
      };
    }
  }
  return null;
}

/** 購入済みアップグレードによる特定設備の倍率を計算する */
export function getBuildingUpgradeMultiplier(
  state: GameState,
  buildingId: BuildingId,
): number {
  let multiplier = 1;
  for (const upgrade of UPGRADES) {
    if (!state.upgrades[upgrade.id]) {
      continue;
    }
    if (
      upgrade.effect.type === 'buildingMultiplier' &&
      upgrade.effect.buildingId === buildingId
    ) {
      multiplier *= upgrade.effect.multiplier;
    }
  }
  return multiplier;
}

/** 購入済みアップグレードによる全体の消化速度倍率（加算方式）を計算する */
export function getGlobalMultiplier(state: GameState): number {
  let bonus = 0;
  for (const upgrade of UPGRADES) {
    if (!state.upgrades[upgrade.id]) {
      continue;
    }
    if (upgrade.effect.type === 'globalBonus') {
      bonus += upgrade.effect.bonus;
    }
  }
  return 1 + bonus;
}

/** 設備1台あたりの現在の消化速度（pt/秒）を計算する */
export function getBuildingUnitProduction(
  state: GameState,
  buildingId: BuildingId,
): number {
  const def = BUILDING_MAP[buildingId];
  const owned = state.buildings[buildingId] ?? 0;
  const milestoneMult = getMilestoneMultiplier(owned);
  const upgradeMult = getBuildingUpgradeMultiplier(state, buildingId);
  const globalMult = getGlobalMultiplier(state);
  return def.baseProduction * milestoneMult * upgradeMult * globalMult;
}

/** 指定した設備の合計消化速度（pt/秒）を計算する */
export function getBuildingProduction(
  state: GameState,
  buildingId: BuildingId,
): number {
  const safeOwned = Math.max(0, Math.floor(state.buildings[buildingId] ?? 0));
  if (safeOwned === 0) {
    return 0;
  }
  return getBuildingUnitProduction(state, buildingId) * safeOwned;
}

/** 全設備の合計消化速度（pt/秒）を計算する */
export function getTotalProductionPerSecond(state: GameState): number {
  return BUILDINGS.reduce((sum, def) => sum + getBuildingProduction(state, def.id), 0);
}

/** 1クリックあたりの獲得ポイントを計算する */
export function getClickPower(state: GameState): number {
  let add = 0;
  let multiplier = 1;

  for (const upgrade of UPGRADES) {
    if (!state.upgrades[upgrade.id]) {
      continue;
    }
    if (upgrade.effect.type === 'clickAdd') {
      add += upgrade.effect.amount;
    } else if (upgrade.effect.type === 'clickMultiplier') {
      multiplier *= upgrade.effect.multiplier;
    }
  }

  return (1 + add) * multiplier;
}

/** 設備が指定数購入可能かどうかを判定する */
export function canBuyBuilding(
  state: GameState,
  buildingId: BuildingId,
  amount: BuyAmount = 1,
): boolean {
  const owned = state.buildings[buildingId] ?? 0;
  return state.points >= getBulkBuildingCost(buildingId, owned, amount);
}

/** 「ゲームをプレイ」クリック時の状態更新 */
export function clickGame(state: GameState): GameState {
  const gain = getClickPower(state);
  return {
    ...state,
    points: state.points + gain,
    totalPoints: state.totalPoints + gain,
    totalClicks: state.totalClicks + 1,
  };
}

/** 設備を購入した後の状態を返す（購入不可なら元の状態を返す） */
export function buyBuilding(
  state: GameState,
  buildingId: BuildingId,
  amount: BuyAmount = 1,
): GameState {
  const owned = state.buildings[buildingId] ?? 0;
  const cost = getBulkBuildingCost(buildingId, owned, amount);

  if (state.points < cost) {
    return state;
  }

  return {
    ...state,
    points: state.points - cost,
    buildings: {
      ...state.buildings,
      [buildingId]: owned + amount,
    },
  };
}

/** アップグレードの出現条件を満たしているかを判定する */
export function isUpgradeUnlocked(state: GameState, upgradeId: UpgradeId): boolean {
  const def = UPGRADE_MAP[upgradeId];
  const { condition } = def;
  switch (condition.type) {
    case 'building':
      return (state.buildings[condition.buildingId] ?? 0) >= condition.count;
    case 'clicks':
      return state.totalClicks >= condition.count;
    case 'totalPoints':
      return state.totalPoints >= condition.amount;
  }
}

/** アップグレードが購入可能かを判定する */
export function canBuyUpgrade(state: GameState, upgradeId: UpgradeId): boolean {
  if (state.upgrades[upgradeId]) {
    return false;
  }
  if (!isUpgradeUnlocked(state, upgradeId)) {
    return false;
  }
  return state.points >= UPGRADE_MAP[upgradeId].cost;
}

/** アップグレードを購入した後の状態を返す（購入不可なら元の状態を返す） */
export function buyUpgrade(state: GameState, upgradeId: UpgradeId): GameState {
  if (!canBuyUpgrade(state, upgradeId)) {
    return state;
  }
  const cost = UPGRADE_MAP[upgradeId].cost;
  return {
    ...state,
    points: state.points - cost,
    upgrades: {
      ...state.upgrades,
      [upgradeId]: true,
    },
  };
}

/** 経過時間（秒）に応じた自動消化を加算する */
export function tickGame(state: GameState, elapsedSeconds: number): GameState {
  if (elapsedSeconds <= 0 || !Number.isFinite(elapsedSeconds)) {
    return state;
  }

  const speed = getTotalProductionPerSecond(state);
  if (speed <= 0) {
    return state;
  }

  const gained = speed * elapsedSeconds;
  return {
    ...state,
    points: state.points + gained,
    totalPoints: state.totalPoints + gained,
  };
}
