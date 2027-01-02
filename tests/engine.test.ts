import { describe, expect, it } from 'vitest';
import { ACHIEVEMENTS, BUILDINGS, UPGRADES } from '../src/game/data';
import {
  applySaleBonus,
  buyBuilding,
  buyUpgrade,
  calculateInstantSaleGain,
  calculatePrestigeGain,
  canBuyBuilding,
  canBuyUpgrade,
  canPrestige,
  checkAchievements,
  clickGame,
  createInitialState,
  createSaleBadge,
  getAchievementMultiplier,
  getBuildingCost,
  getBuildingProduction,
  getBulkBuildingCost,
  getClearMountainMultiplier,
  getClickPower,
  getGlobalMultiplier,
  getMedalMultiplier,
  getMilestoneMultiplier,
  getNextMilestone,
  getPointsForNextMedal,
  getPointsForNextStackLevel,
  getProductionBreakdown,
  getSortedUpgrades,
  getStackHeight,
  getTotalProductionPerSecond,
  getUnlockedAchievementCount,
  isBuildingUnlocked,
  isSaleBadgeExpired,
  isUpgradeUnlocked,
  performPrestige,
  pickSaleEffect,
  scheduleNextSale,
  tickGame,
} from '../src/game/engine';

describe('設備定義・解放・コスト計算', () => {
  it('設備8種・アップグレード32種・実績10種が定義されている', () => {
    expect(BUILDINGS).toHaveLength(8);
    expect(UPGRADES).toHaveLength(32);
    expect(ACHIEVEMENTS).toHaveLength(10);
  });

  it('周回累計獲得が初期コストの半分に達すると設備が解放される', () => {
    const state = createInitialState();
    expect(isBuildingUnlocked(state, 'wiki')).toBe(false);
    expect(isBuildingUnlocked({ ...state, runTotalPoints: 7.5 }, 'wiki')).toBe(true);
    expect(isBuildingUnlocked({ ...state, runTotalPoints: 50 }, 'shelf')).toBe(true);
  });

  it('1台購入コストは所持数に応じて1.15倍（切り上げ）で増加する', () => {
    expect(getBuildingCost('wiki', 0)).toBe(15);
    expect(getBuildingCost('wiki', 1)).toBe(18);
    expect(getBuildingCost('shelf', 0)).toBe(100);
    expect(getBuildingCost('chair', 0)).toBe(1100);
  });

  it('x10購入のコストは等比数列の和で計算され、10台分払えるときだけ買える', () => {
    // owned=0: 15 * (1.15^10 - 1) / 0.15 = 304.5557... -> 305
    expect(getBulkBuildingCost('wiki', 0, 10)).toBe(305);
    // owned=5: 15 * 1.15^5 * (1.15^10 - 1) / 0.15 = 612.569... -> 613
    expect(getBulkBuildingCost('wiki', 5, 10)).toBe(613);
    // shelf owned=0: 100 * (1.15^10 - 1) / 0.15 = 2030.37... -> 2031
    expect(getBulkBuildingCost('shelf', 0, 10)).toBe(2031);

    const insufficient = { ...createInitialState(), points: 304, runTotalPoints: 304 };
    expect(canBuyBuilding(insufficient, 'wiki', 10)).toBe(false);
    expect(buyBuilding(insufficient, 'wiki', 10)).toBe(insufficient);

    const sufficient = { ...createInitialState(), points: 305, runTotalPoints: 305 };
    expect(canBuyBuilding(sufficient, 'wiki', 10)).toBe(true);
    const after = buyBuilding(sufficient, 'wiki', 10);
    expect(after.points).toBe(0);
    expect(after.buildings.wiki).toBe(10);
  });
});

describe('マイルストーンと消化速度計算', () => {
  it('10 / 25 / 50 / 100 台で倍率が累積して2倍になる', () => {
    expect(getMilestoneMultiplier(9)).toBe(1);
    expect(getMilestoneMultiplier(10)).toBe(2);
    expect(getMilestoneMultiplier(25)).toBe(4);
    expect(getMilestoneMultiplier(50)).toBe(8);
    expect(getMilestoneMultiplier(100)).toBe(16);

    expect(getNextMilestone(7)).toEqual({ target: 10, remaining: 3 });
    expect(getNextMilestone(10)).toEqual({ target: 25, remaining: 15 });
    expect(getNextMilestone(100)).toBeNull();
  });

  it('設備10台到達でその設備の消化速度が2倍になる', () => {
    const base = createInitialState();
    const state = {
      ...base,
      buildings: { ...base.buildings, shelf: 10 }, // 1 * 10 * 2 = 20 pt/秒
    };
    expect(getBuildingProduction(state, 'shelf')).toBe(20);
    expect(getTotalProductionPerSecond(state)).toBe(20);
  });
});

describe('購入式アップグレード', () => {
  it('条件を満たすと出現し、購入すると効果が反映される', () => {
    const base = createInitialState();
    const unlockedState = {
      ...base,
      points: 10_000,
      totalPoints: 10_000,
      runTotalPoints: 10_000,
      totalClicks: 100,
      buildings: { ...base.buildings, wiki: 10 },
    };

    expect(isUpgradeUnlocked(unlockedState, 'wiki_bookmark')).toBe(true);
    expect(isUpgradeUnlocked(unlockedState, 'click_mash')).toBe(true);
    expect(isUpgradeUnlocked(unlockedState, 'finger_cot')).toBe(false);

    const afterWikiUp = buyUpgrade(unlockedState, 'wiki_bookmark');
    expect(afterWikiUp.upgrades.wiki_bookmark).toBe(true);
    expect(afterWikiUp.points).toBe(9_000);
    // 0.1 * 10 * 2(milestone) * 2(upgrade) * 1.07(クリアの山7段) = 4.28 pt/秒
    expect(getBuildingProduction(afterWikiUp, 'wiki')).toBeCloseTo(4.28);
  });

  it('クリック系アップグレード4種でクリック獲得量が増える', () => {
    const base = createInitialState();
    const state = {
      ...base,
      points: 10_000_000,
      totalPoints: 10_000_000,
      runTotalPoints: 10_000_000,
      totalClicks: 20_000,
    };

    expect(getClickPower(state)).toBe(1);
    let next = buyUpgrade(state, 'click_mash'); // +1 -> 2
    expect(getClickPower(next)).toBe(2);

    next = buyUpgrade(next, 'finger_cot'); // ×2 -> 4
    expect(getClickPower(next)).toBe(4);

    next = buyUpgrade(next, 'rapid_technique'); // ×2 -> 8
    expect(getClickPower(next)).toBe(8);

    next = buyUpgrade(next, 'finger_breakthrough'); // ×3 -> 24
    expect(getClickPower(next)).toBe(24);

    const afterClick = clickGame(next);
    expect(afterClick.points).toBe(next.points + 24);
    expect(afterClick.totalClicks).toBe(20_001);
  });

  it('全体倍率アップグレード4種が加算で反映される', () => {
    const base = createInitialState();
    const state = {
      ...base,
      points: 100_000_000,
      totalPoints: 100_000_000,
      runTotalPoints: 100_000_000, // クリアの山20段 (+20% -> 1.2倍)
      buildings: { ...base.buildings, shelf: 1 }, // 1 pt/秒
    };

    let next = buyUpgrade(state, 'easy_mode'); // +10%
    next = buyUpgrade(next, 'digestion_declare'); // +15%
    next = buyUpgrade(next, 'sale_mute'); // +20%
    next = buyUpgrade(next, 'new_game_ban'); // +25%

    expect(canBuyUpgrade(next, 'new_game_ban')).toBe(false);
    expect(getGlobalMultiplier(next)).toBeCloseTo(1.7);
    // 1 * 1.7(全体) * 1.2(クリアの山20段) = 2.04
    expect(getTotalProductionPerSecond(next)).toBeCloseTo(2.04);

    const afterTick = tickGame(next, 10);
    expect(afterTick.points).toBeCloseTo(next.points + 20.4);
  });

  it('アップグレード一覧は「購入可能 → 条件未達成 → 購入済み」（各グループ内コスト順）に並ぶ', () => {
    const base = createInitialState();
    const state = {
      ...base,
      points: 6_000,
      runTotalPoints: 6_000,
      totalClicks: 1_000,
      buildings: { ...base.buildings, wiki: 10, shelf: 10 },
      upgrades: { ...base.upgrades, click_mash: true }, // 購入済み (cost 500)
    };

    const sorted = getSortedUpgrades(state);
    expect(sorted).toHaveLength(32);

    // 先頭は購入可能グループ（wiki_bookmark: 1000, shelf_tidy: 5000, finger_cot: 10000はポイント不足）
    expect(sorted[0].id).toBe('wiki_bookmark');
    expect(sorted[1].id).toBe('shelf_tidy');

    // 末尾は購入済みグループ
    expect(sorted[sorted.length - 1].id).toBe('click_mash');
  });
});

describe('転生「新作ラッシュ」', () => {
  it('周回累計獲得からクリアメダル獲得数と次メダルまでの残量を計算できる', () => {
    expect(calculatePrestigeGain(999_999)).toBe(0);
    expect(calculatePrestigeGain(1_000_000)).toBe(1);
    expect(calculatePrestigeGain(4_000_000)).toBe(2);
    expect(calculatePrestigeGain(100_000_000)).toBe(10);

    expect(getPointsForNextMedal(0)).toBe(1_000_000);
    expect(getPointsForNextMedal(1_000_000)).toBe(3_000_000);
    expect(getPointsForNextMedal(4_000_000)).toBe(5_000_000);
  });

  it('クリアメダル倍率（1 + 0.10 * クリアメダル数）が消化速度とクリックの両方に適用される', () => {
    const base = createInitialState();
    const state = {
      ...base,
      medals: 10, // +100% -> 2.0倍
      buildings: { ...base.buildings, shelf: 1 }, // 1 * 2.0 = 2.0 pt/秒
    };

    expect(getMedalMultiplier(5)).toBeCloseTo(1.5);
    expect(getMedalMultiplier(10)).toBeCloseTo(2.0);
    expect(getTotalProductionPerSecond(state)).toBeCloseTo(2.0);
    expect(getClickPower(state)).toBeCloseTo(2.0);
  });

  it('転生すると設備・ポイント・アップグレード・周回累計がリセットされ、クリアメダル・実績・統計が保持される', () => {
    const base = createInitialState();
    const state = {
      ...base,
      points: 500_000,
      totalPoints: 5_000_000,
      runTotalPoints: 4_000_000, // クリアメダル +2
      totalClicks: 250,
      medals: 3,
      prestigeCount: 1,
      buildings: { ...base.buildings, wiki: 20, shelf: 10 },
      upgrades: { ...base.upgrades, click_mash: true, wiki_bookmark: true },
      achievements: { ...base.achievements, first_clear: true },
    };

    expect(canPrestige(state)).toBe(true);
    const next = performPrestige(state);

    expect(next.points).toBe(0);
    expect(next.runTotalPoints).toBe(0);
    expect(next.buildings.wiki).toBe(0);
    expect(next.buildings.shelf).toBe(0);
    expect(next.upgrades.click_mash).toBe(false);
    expect(next.upgrades.wiki_bookmark).toBe(false);

    expect(next.medals).toBe(5);
    expect(next.prestigeCount).toBe(2);
    expect(next.totalPoints).toBe(5_000_000);
    expect(next.totalClicks).toBe(250);
    expect(next.achievements.first_clear).toBe(true);
  });

  it('周回累計100万未満では転生できない', () => {
    const state = { ...createInitialState(), runTotalPoints: 999_999 };
    expect(canPrestige(state)).toBe(false);
    expect(performPrestige(state)).toBe(state);
  });
});

describe('クリアの山の段数とボーナス計算', () => {
  it('100pt未満は0段、2倍ごとに1段増え、上限20段になる', () => {
    expect(getStackHeight(0)).toBe(0);
    expect(getStackHeight(99)).toBe(0);
    expect(getStackHeight(100)).toBe(1);
    expect(getStackHeight(199)).toBe(1);
    expect(getStackHeight(200)).toBe(2);
    expect(getStackHeight(44_000)).toBe(9);
    expect(getStackHeight(1_000_000)).toBe(14);
    expect(getStackHeight(100_000_000)).toBe(20);
  });

  it('1段ごとに消化速度+1%（最大+20%）となり、他の倍率と乗算で重なる', () => {
    expect(getClearMountainMultiplier(0)).toBe(1);
    expect(getClearMountainMultiplier(100)).toBeCloseTo(1.01);
    expect(getClearMountainMultiplier(44_000)).toBeCloseTo(1.09);
    expect(getClearMountainMultiplier(100_000_000)).toBeCloseTo(1.2);

    const base = createInitialState();
    const state = {
      ...base,
      medals: 5, // 1.5倍
      runTotalPoints: 1_000_000, // 14段 -> 1.14倍
      feverRemainingSeconds: 10, // 7倍
      buildings: { ...base.buildings, shelf: 1 }, // 1 pt/秒
    };
    // 1 * 1.5 * 7 * 1.14 = 11.97
    expect(getTotalProductionPerSecond(state)).toBeCloseTo(11.97);
  });

  it('次の段までの残りポイントを計算でき、20段到達時はnullになる', () => {
    expect(getPointsForNextStackLevel(0)).toBe(100);
    expect(getPointsForNextStackLevel(60)).toBe(40);
    expect(getPointsForNextStackLevel(100)).toBe(100); // 次は200pt
    expect(getPointsForNextStackLevel(150)).toBe(50);
    expect(getPointsForNextStackLevel(100_000_000)).toBeNull();
  });
});

describe('実績システム (checkAchievements)', () => {
  it('条件達成で実績が解放され、2回目以降は再通知されない', () => {
    const base = createInitialState();
    const state = {
      ...base,
      totalPoints: 1_500,
      prestigeCount: 1,
      offlineReturns: 1,
      saleClicks: 10,
      buildings: { ...base.buildings, wiki: 50 },
    };

    const first = checkAchievements(state);
    expect(first.newlyUnlocked).toEqual([
      'first_clear',
      'digestion_10',
      'digestion_100',
      'digestion_1000',
      'buildings_50',
      'first_prestige',
      'sale_10',
      'offline_return',
    ]);
    expect(first.nextState.achievements.first_prestige).toBe(true);
    expect(first.nextState.achievements.digestion_10000).toBe(false);

    const second = checkAchievements(first.nextState);
    expect(second.newlyUnlocked).toEqual([]);
    expect(second.nextState).toBe(first.nextState);
  });

  it('実績ボーナス（+1%/個）が達成数0・途中・全達成で計算され、転生後も保持される', () => {
    const base = createInitialState();
    expect(getUnlockedAchievementCount(base)).toBe(0);
    expect(getAchievementMultiplier(base)).toBe(1);

    const partial = {
      ...base,
      achievements: {
        ...base.achievements,
        first_clear: true,
        digestion_10: true,
        digestion_100: true,
      },
      buildings: { ...base.buildings, shelf: 1 }, // 1 pt/秒
    };
    expect(getUnlockedAchievementCount(partial)).toBe(3);
    expect(getAchievementMultiplier(partial)).toBeCloseTo(1.03);
    expect(getTotalProductionPerSecond(partial)).toBeCloseTo(1.03);

    const allUnlocked = ACHIEVEMENTS.reduce(
      (acc, def) => ({ ...acc, [def.id]: true }),
      { ...base.achievements },
    );
    const fullState = {
      ...base,
      runTotalPoints: 4_000_000,
      achievements: allUnlocked,
    };
    expect(getUnlockedAchievementCount(fullState)).toBe(10);
    expect(getAchievementMultiplier(fullState)).toBeCloseTo(1.1);

    const afterPrestige = performPrestige(fullState);
    expect(getUnlockedAchievementCount(afterPrestige)).toBe(10);
    expect(getAchievementMultiplier(afterPrestige)).toBeCloseTo(1.1);
  });

  it('消化速度の内訳計算が最終消化速度と一致する', () => {
    const base = createInitialState();
    const state = {
      ...base,
      medals: 5, // ×1.5
      runTotalPoints: 1_000_000, // 14段 -> ×1.14
      feverRemainingSeconds: 20, // ×7
      buildings: { ...base.buildings, shelf: 10 }, // 1 * 10 * 2(milestone) = 20 pt/秒
      upgrades: { ...base.upgrades, easy_mode: true }, // +10% -> ×1.10
      achievements: { ...base.achievements, first_clear: true, digestion_10: true }, // +2% -> ×1.02
    };

    const breakdown = getProductionBreakdown(state);
    expect(breakdown.baseBuildingSpeed).toBeCloseTo(20);
    expect(breakdown.globalUpgradeMultiplier).toBeCloseTo(1.1);
    expect(breakdown.medalMultiplier).toBeCloseTo(1.5);
    expect(breakdown.clearMountainMultiplier).toBeCloseTo(1.14);
    expect(breakdown.achievementMultiplier).toBeCloseTo(1.02);
    expect(breakdown.feverMultiplier).toBe(7);
    expect(breakdown.totalSpeed).toBeCloseTo(getTotalProductionPerSecond(state));
  });
});

describe('限定セールイベント', () => {
  it('出現タイミングとバッジ有効期限を時刻・乱数注入で決定できる', () => {
    const now = 1_000_000;
    // ratio=0.5 -> 5分 * (0.5 + 0.5) = 300,000ms
    expect(scheduleNextSale(now, () => 0.5)).toBe(now + 300_000);

    const badge = createSaleBadge(now, () => 0.5);
    expect(badge.xPercent).toBeCloseTo(50);
    expect(badge.yPercent).toBeCloseTo(50);
    expect(isSaleBadgeExpired(badge, now + 14_999)).toBe(false);
    expect(isSaleBadgeExpired(badge, now + 15_000)).toBe(true);
  });

  it('乱数に応じて3種のセール効果が選ばれる', () => {
    expect(pickSaleEffect(() => 0.0)).toBe('instant');
    expect(pickSaleEffect(() => 0.4)).toBe('fever');
    expect(pickSaleEffect(() => 0.9)).toBe('stack_boost');
  });

  it('即時獲得は5分分（上限: 所持10%＋2分分）を加算する', () => {
    const base = createInitialState();
    const state = {
      ...base,
      points: 1000,
      buildings: { ...base.buildings, shelf: 10 }, // 1 * 10 * 2 = 20 pt/秒
    };
    // 5分 = 20 * 300 = 6000
    // 上限 = 1000 * 0.10 + 20 * 120 = 100 + 2400 = 2500
    expect(calculateInstantSaleGain(state)).toBe(2_500);

    const result = applySaleBonus(state, 'instant');
    expect(result.instantGained).toBe(2_500);
    expect(result.nextState.points).toBe(3_500);
    expect(result.nextState.saleClicks).toBe(1);
  });

  it('フィーバーは30秒間消化速度×7、終了すると元に戻る', () => {
    const base = createInitialState();
    const state = {
      ...base,
      buildings: { ...base.buildings, shelf: 1 }, // 1 pt/秒
    };

    const { nextState: feverState } = applySaleBonus(state, 'fever');
    expect(feverState.feverRemainingSeconds).toBe(30);
    expect(getTotalProductionPerSecond(feverState)).toBe(7);

    const mid = tickGame(feverState, 10);
    expect(mid.feverRemainingSeconds).toBe(20);
    expect(getTotalProductionPerSecond(mid)).toBe(7);

    const ended = tickGame(mid, 25);
    expect(ended.feverRemainingSeconds).toBe(0);
    // runTotalPoints が 245pt（クリアの山2段 = ×1.02）になり、フィーバー×7が解除されて 1.02 になる
    expect(getTotalProductionPerSecond(ended)).toBeCloseTo(1.02);
  });

  it('積み増しは10分間クリック×10、終了すると元に戻る', () => {
    const state = createInitialState();
    const { nextState: boosted } = applySaleBonus(state, 'stack_boost');
    expect(boosted.clickBoostRemainingSeconds).toBe(600);
    expect(getClickPower(boosted)).toBe(10);

    const ended = tickGame(boosted, 600);
    expect(ended.clickBoostRemainingSeconds).toBe(0);
    expect(getClickPower(ended)).toBe(1);
  });
});
