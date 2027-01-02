import {
  ACHIEVEMENTS,
  ACHIEVEMENT_BONUS_PER_UNIT,
  BUILDING_MAP,
  BUILDINGS,
  CLEAR_MOUNTAIN_BONUS_PER_LEVEL,
  COST_GROWTH_RATE,
  FEVER_DURATION_SECONDS,
  FEVER_MULTIPLIER,
  MAX_STACK_HEIGHT,
  MEDAL_BONUS_PER_UNIT,
  MILESTONE_THRESHOLDS,
  PRESTIGE_THRESHOLD,
  SALE_AVG_INTERVAL_MS,
  SALE_DURATION_MS,
  STACK_BASE_POINTS,
  STACK_BOOST_DURATION_SECONDS,
  STACK_BOOST_MULTIPLIER,
  UPGRADE_MAP,
  UPGRADES,
  type AchievementId,
  type BuildingId,
  type UpgradeDefinition,
  type UpgradeId,
} from './data';

export type BuyAmount = 1 | 10;

export type SaleEffectType = 'instant' | 'fever' | 'stack_boost';

export interface ActiveSaleBadge {
  xPercent: number;
  yPercent: number;
  expiresAt: number;
}

export interface GameState {
  points: number;
  /** 全期間の累計獲得ポイント（転生で保持） */
  totalPoints: number;
  /** この周回の累計獲得ポイント（転生でリセット） */
  runTotalPoints: number;
  totalClicks: number;
  medals: number;
  prestigeCount: number;
  saleClicks: number;
  offlineReturns: number;
  /** フィーバー残り秒数 */
  feverRemainingSeconds: number;
  /** 積み増し（クリック×10）残り秒数 */
  clickBoostRemainingSeconds: number;
  buildings: Record<BuildingId, number>;
  upgrades: Record<UpgradeId, boolean>;
  achievements: Record<AchievementId, boolean>;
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

/** 初期の実績解除状態マップを生成する */
export function createEmptyAchievements(): Record<AchievementId, boolean> {
  return ACHIEVEMENTS.reduce(
    (acc, def) => {
      acc[def.id] = false;
      return acc;
    },
    {} as Record<AchievementId, boolean>,
  );
}

/** ゲームの初期状態を生成する */
export function createInitialState(): GameState {
  return {
    points: 0,
    totalPoints: 0,
    runTotalPoints: 0,
    totalClicks: 0,
    medals: 0,
    prestigeCount: 0,
    saleClicks: 0,
    offlineReturns: 0,
    feverRemainingSeconds: 0,
    clickBoostRemainingSeconds: 0,
    buildings: createEmptyBuildings(),
    upgrades: createEmptyUpgrades(),
    achievements: createEmptyAchievements(),
  };
}

/** 設備が解放済み（名前・フレーバー表示対象）かどうかを判定する */
export function isBuildingUnlocked(state: GameState, buildingId: BuildingId): boolean {
  const def = BUILDING_MAP[buildingId];
  const owned = state.buildings[buildingId] ?? 0;
  return owned > 0 || state.runTotalPoints >= def.baseCost / 2;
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

/** クリアメダルによる永続倍率（1 + 0.10 × クリアメダル数）を計算する */
export function getMedalMultiplier(medals: number): number {
  const safeMedals = Math.max(0, Math.floor(medals));
  return 1 + MEDAL_BONUS_PER_UNIT * safeMedals;
}

/** フィーバー（限定セール効果）による消化速度倍率を返す */
export function getFeverMultiplier(state: GameState): number {
  return state.feverRemainingSeconds > 0 ? FEVER_MULTIPLIER : 1;
}

/** 積み増し（限定セール効果）によるクリック倍率を返す */
export function getClickBoostMultiplier(state: GameState): number {
  return state.clickBoostRemainingSeconds > 0 ? STACK_BOOST_MULTIPLIER : 1;
}

/** 達成済み実績の数を返す */
export function getUnlockedAchievementCount(state: GameState): number {
  let count = 0;
  for (const def of ACHIEVEMENTS) {
    if (state.achievements[def.id]) {
      count += 1;
    }
  }
  return count;
}

/** 実績ボーナス倍率（1 + 0.01 × 達成数、最大+10%）を計算する */
export function getAchievementMultiplier(state: GameState): number {
  return 1 + ACHIEVEMENT_BONUS_PER_UNIT * getUnlockedAchievementCount(state);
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
  const medalMult = getMedalMultiplier(state.medals);
  const feverMult = getFeverMultiplier(state);
  const mountainMult = getClearMountainMultiplier(state.runTotalPoints);
  const achievementMult = getAchievementMultiplier(state);
  return (
    def.baseProduction *
    milestoneMult *
    upgradeMult *
    globalMult *
    medalMult *
    feverMult *
    mountainMult *
    achievementMult
  );
}

export interface ProductionBreakdown {
  /** 設備合計（基礎 × マイルストーン × 設備個別アップグレード） */
  baseBuildingSpeed: number;
  globalUpgradeMultiplier: number;
  medalMultiplier: number;
  clearMountainMultiplier: number;
  achievementMultiplier: number;
  feverMultiplier: number;
  totalSpeed: number;
}

/** 消化速度の内訳と最終速度を計算する */
export function getProductionBreakdown(state: GameState): ProductionBreakdown {
  const baseBuildingSpeed = BUILDINGS.reduce((sum, def) => {
    const owned = Math.max(0, Math.floor(state.buildings[def.id] ?? 0));
    if (owned === 0) {
      return sum;
    }
    const milestoneMult = getMilestoneMultiplier(owned);
    const upgradeMult = getBuildingUpgradeMultiplier(state, def.id);
    return sum + def.baseProduction * milestoneMult * upgradeMult * owned;
  }, 0);

  const globalUpgradeMultiplier = getGlobalMultiplier(state);
  const medalMultiplier = getMedalMultiplier(state.medals);
  const clearMountainMultiplier = getClearMountainMultiplier(state.runTotalPoints);
  const achievementMultiplier = getAchievementMultiplier(state);
  const feverMultiplier = getFeverMultiplier(state);

  const totalSpeed =
    baseBuildingSpeed *
    globalUpgradeMultiplier *
    medalMultiplier *
    clearMountainMultiplier *
    achievementMultiplier *
    feverMultiplier;

  return {
    baseBuildingSpeed,
    globalUpgradeMultiplier,
    medalMultiplier,
    clearMountainMultiplier,
    achievementMultiplier,
    feverMultiplier,
    totalSpeed,
  };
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

/** 1クリックあたりの獲得ポイントを計算する（クリアメダル倍率も適用） */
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

  return (
    (1 + add) *
    multiplier *
    getMedalMultiplier(state.medals) *
    getClickBoostMultiplier(state)
  );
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
    runTotalPoints: state.runTotalPoints + gain,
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
      return state.runTotalPoints >= condition.amount;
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

/** 経過時間（秒）に応じた自動消化と一時バフ残り時間を更新する */
export function tickGame(state: GameState, elapsedSeconds: number): GameState {
  if (elapsedSeconds <= 0 || !Number.isFinite(elapsedSeconds)) {
    return state;
  }

  const speed = getTotalProductionPerSecond(state);
  const hasActiveBuff =
    state.feverRemainingSeconds > 0 || state.clickBoostRemainingSeconds > 0;

  if (speed <= 0 && !hasActiveBuff) {
    return state;
  }

  const gained = speed * elapsedSeconds;
  return {
    ...state,
    points: state.points + gained,
    totalPoints: state.totalPoints + gained,
    runTotalPoints: state.runTotalPoints + gained,
    feverRemainingSeconds: Math.max(0, state.feverRemainingSeconds - elapsedSeconds),
    clickBoostRemainingSeconds: Math.max(
      0,
      state.clickBoostRemainingSeconds - elapsedSeconds,
    ),
  };
}

/** アップグレード一覧を「購入可能 → 条件未達成 → 購入済み」（各グループ内コスト順）に並べて返す */
export function getSortedUpgrades(state: GameState): UpgradeDefinition[] {
  const getGroupRank = (def: UpgradeDefinition): number => {
    if (state.upgrades[def.id]) {
      return 2;
    }
    if (canBuyUpgrade(state, def.id)) {
      return 0;
    }
    return 1;
  };

  return [...UPGRADES].sort((a, b) => {
    const rankDiff = getGroupRank(a) - getGroupRank(b);
    if (rankDiff !== 0) {
      return rankDiff;
    }
    return a.cost - b.cost;
  });
}

/** 周回累計獲得から獲得できるクリアメダル数を計算する */
export function calculatePrestigeGain(runTotalPoints: number): number {
  if (!Number.isFinite(runTotalPoints) || runTotalPoints < PRESTIGE_THRESHOLD) {
    return 0;
  }
  return Math.floor(Math.sqrt(runTotalPoints / PRESTIGE_THRESHOLD));
}

/** 次のクリアメダル獲得までに必要な残り周回累計獲得ポイントを計算する */
export function getPointsForNextMedal(runTotalPoints: number): number {
  const safeRunTotal = Math.max(0, Number.isFinite(runTotalPoints) ? runTotalPoints : 0);
  const currentGain = calculatePrestigeGain(safeRunTotal);
  const nextThreshold = Math.pow(currentGain + 1, 2) * PRESTIGE_THRESHOLD;
  return Math.max(0, nextThreshold - safeRunTotal);
}

/** 転生可能かどうかを判定する */
export function canPrestige(state: GameState): boolean {
  return calculatePrestigeGain(state.runTotalPoints) > 0;
}

/** 転生「新作ラッシュ」を実行した後の状態を返す */
export function performPrestige(state: GameState): GameState {
  const gain = calculatePrestigeGain(state.runTotalPoints);
  if (gain <= 0) {
    return state;
  }

  return {
    ...state,
    points: 0,
    runTotalPoints: 0,
    feverRemainingSeconds: 0,
    clickBoostRemainingSeconds: 0,
    medals: state.medals + gain,
    prestigeCount: state.prestigeCount + 1,
    buildings: createEmptyBuildings(),
    upgrades: createEmptyUpgrades(),
  };
}

/** 周回累計獲得からクリアの山の段数（0〜20段）を計算する */
export function getStackHeight(runTotalPoints: number): number {
  if (!Number.isFinite(runTotalPoints) || runTotalPoints < STACK_BASE_POINTS) {
    return 0;
  }
  const level = Math.floor(Math.log2(runTotalPoints / STACK_BASE_POINTS)) + 1;
  return Math.min(MAX_STACK_HEIGHT, Math.max(0, level));
}

/** クリアの山の段数に応じた消化速度倍率（1段ごとに+1%、最大+20%）を計算する */
export function getClearMountainMultiplier(runTotalPoints: number): number {
  return 1 + CLEAR_MOUNTAIN_BONUS_PER_LEVEL * getStackHeight(runTotalPoints);
}

/** 次の段までに必要な残り周回累計獲得ポイントを返す（上限到達時は null） */
export function getPointsForNextStackLevel(runTotalPoints: number): number | null {
  const safeRunTotal = Math.max(0, Number.isFinite(runTotalPoints) ? runTotalPoints : 0);
  const height = getStackHeight(safeRunTotal);
  if (height >= MAX_STACK_HEIGHT) {
    return null;
  }
  const nextThreshold =
    height === 0 ? STACK_BASE_POINTS : STACK_BASE_POINTS * Math.pow(2, height);
  return Math.max(0, nextThreshold - safeRunTotal);
}

/** 所有している設備の合計台数を計算する */
export function getTotalBuildingsCount(state: GameState): number {
  return BUILDINGS.reduce((sum, def) => sum + (state.buildings[def.id] ?? 0), 0);
}

/** 指定した実績の達成条件を満たしているかを判定する */
export function isAchievementConditionMet(
  state: GameState,
  achievementId: AchievementId,
): boolean {
  const totalBuildings = getTotalBuildingsCount(state);
  switch (achievementId) {
    case 'first_clear':
      return state.totalPoints >= 1;
    case 'digestion_10':
      return state.totalPoints >= 10;
    case 'digestion_100':
      return state.totalPoints >= 100;
    case 'digestion_1000':
      return state.totalPoints >= 1_000;
    case 'digestion_10000':
      return state.totalPoints >= 10_000;
    case 'buildings_50':
      return totalBuildings >= 50;
    case 'buildings_200':
      return totalBuildings >= 200;
    case 'first_prestige':
      return state.prestigeCount >= 1;
    case 'sale_10':
      return state.saleClicks >= 10;
    case 'offline_return':
      return state.offlineReturns >= 1;
  }
}

/** 未解除の実績をチェックして更新し、今回新たに解除された実績ID一覧を返す */
export function checkAchievements(state: GameState): {
  nextState: GameState;
  newlyUnlocked: AchievementId[];
} {
  const newlyUnlocked: AchievementId[] = [];

  for (const def of ACHIEVEMENTS) {
    if (state.achievements[def.id]) {
      continue;
    }
    if (isAchievementConditionMet(state, def.id)) {
      newlyUnlocked.push(def.id);
    }
  }

  if (newlyUnlocked.length === 0) {
    return { nextState: state, newlyUnlocked };
  }

  const nextAchievements = { ...state.achievements };
  for (const id of newlyUnlocked) {
    nextAchievements[id] = true;
  }

  return {
    nextState: {
      ...state,
      achievements: nextAchievements,
    },
    newlyUnlocked,
  };
}

/** 次回セールバッジの出現時刻（ms）を算出する（平均5分、2.5〜7.5分） */
export function scheduleNextSale(
  nowMs: number,
  randomFn: () => number = Math.random,
): number {
  const ratio = Math.min(1, Math.max(0, randomFn()));
  return nowMs + Math.round(SALE_AVG_INTERVAL_MS * (0.5 + ratio));
}

/** 限定セールバッジの出現位置と有効期限を生成する */
export function createSaleBadge(
  nowMs: number,
  randomFn: () => number = Math.random,
): ActiveSaleBadge {
  const rx = Math.min(1, Math.max(0, randomFn()));
  const ry = Math.min(1, Math.max(0, randomFn()));
  return {
    xPercent: 18 + rx * 64,
    yPercent: 22 + ry * 56,
    expiresAt: nowMs + SALE_DURATION_MS,
  };
}

/** 限定セールバッジが期限切れかどうかを判定する */
export function isSaleBadgeExpired(badge: ActiveSaleBadge, nowMs: number): boolean {
  return nowMs >= badge.expiresAt;
}

/** ランダムに限定セール効果を選ぶ */
export function pickSaleEffect(randomFn: () => number = Math.random): SaleEffectType {
  const effects: readonly SaleEffectType[] = ['instant', 'fever', 'stack_boost'];
  const index = Math.min(effects.length - 1, Math.max(0, Math.floor(randomFn() * effects.length)));
  return effects[index];
}

/** 即時獲得セール効果のポイントを計算する（5分分、上限: 所持の10%＋2分分） */
export function calculateInstantSaleGain(state: GameState): number {
  const speed = getTotalProductionPerSecond(state);
  const fiveMinutes = speed * 5 * 60;
  const cap = state.points * 0.1 + speed * 2 * 60;
  return Math.max(0, Math.min(fiveMinutes, cap));
}

/** 限定セール効果を状態に適用する */
export function applySaleBonus(
  state: GameState,
  effect: SaleEffectType,
): { nextState: GameState; effect: SaleEffectType; instantGained: number } {
  const baseNext: GameState = {
    ...state,
    saleClicks: state.saleClicks + 1,
  };

  switch (effect) {
    case 'instant': {
      const instantGained = calculateInstantSaleGain(state);
      return {
        nextState: {
          ...baseNext,
          points: baseNext.points + instantGained,
          totalPoints: baseNext.totalPoints + instantGained,
          runTotalPoints: baseNext.runTotalPoints + instantGained,
        },
        effect,
        instantGained,
      };
    }
    case 'fever':
      return {
        nextState: {
          ...baseNext,
          feverRemainingSeconds: FEVER_DURATION_SECONDS,
        },
        effect,
        instantGained: 0,
      };
    case 'stack_boost':
      return {
        nextState: {
          ...baseNext,
          clickBoostRemainingSeconds: STACK_BOOST_DURATION_SECONDS,
        },
        effect,
        instantGained: 0,
      };
  }
}
