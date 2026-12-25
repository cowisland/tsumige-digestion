import { describe, expect, it } from 'vitest';
import { BUILDINGS, UPGRADES } from '../src/game/data';
import {
  buyBuilding,
  buyUpgrade,
  canBuyBuilding,
  canBuyUpgrade,
  clickGame,
  createInitialState,
  getBuildingCost,
  getBuildingProduction,
  getBulkBuildingCost,
  getClickPower,
  getGlobalMultiplier,
  getMilestoneMultiplier,
  getNextMilestone,
  getTotalProductionPerSecond,
  isBuildingUnlocked,
  isUpgradeUnlocked,
  tickGame,
} from '../src/game/engine';

describe('設備定義・解放・コスト計算', () => {
  it('設備が8種定義されている', () => {
    expect(BUILDINGS).toHaveLength(8);
    expect(UPGRADES).toHaveLength(8);
  });

  it('累計獲得が初期コストの半分に達すると設備が解放される', () => {
    const state = createInitialState();
    expect(isBuildingUnlocked(state, 'wiki')).toBe(false);
    expect(isBuildingUnlocked({ ...state, totalPoints: 7.5 }, 'wiki')).toBe(true);
    expect(isBuildingUnlocked({ ...state, totalPoints: 50 }, 'shelf')).toBe(true);
  });

  it('1台購入コストは所持数に応じて1.15倍（切り上げ）で増加する', () => {
    expect(getBuildingCost('wiki', 0)).toBe(15);
    expect(getBuildingCost('wiki', 1)).toBe(18);
    expect(getBuildingCost('shelf', 0)).toBe(100);
    expect(getBuildingCost('chair', 0)).toBe(1100);
  });

  it('x10購入のコストは等比数列の和で計算され、10台分払えるときだけ買える', () => {
    // 15 * (1.15^10 - 1) / (1.15 - 1) = 304.5557... -> 305
    const cost10 = getBulkBuildingCost('wiki', 0, 10);
    expect(cost10).toBe(305);

    const insufficient = { ...createInitialState(), points: 304, totalPoints: 304 };
    expect(canBuyBuilding(insufficient, 'wiki', 10)).toBe(false);
    expect(buyBuilding(insufficient, 'wiki', 10)).toBe(insufficient);

    const sufficient = { ...createInitialState(), points: 305, totalPoints: 305 };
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
      totalClicks: 100,
      buildings: { ...base.buildings, wiki: 10 },
    };

    expect(isUpgradeUnlocked(unlockedState, 'wiki_bookmark')).toBe(true);
    expect(isUpgradeUnlocked(unlockedState, 'click_mash')).toBe(true);
    expect(isUpgradeUnlocked(unlockedState, 'finger_cot')).toBe(false);

    // 攻略Wikiのブックマーク購入で wiki がさらに ×2（マイルストーン×2 と合わせて ×4）
    const afterWikiUp = buyUpgrade(unlockedState, 'wiki_bookmark');
    expect(afterWikiUp.upgrades.wiki_bookmark).toBe(true);
    expect(afterWikiUp.points).toBe(9_000);
    // 0.1 * 10 * 2(milestone) * 2(upgrade) = 4.0 pt/秒
    expect(getBuildingProduction(afterWikiUp, 'wiki')).toBeCloseTo(4);
  });

  it('クリック系アップグレードでクリック獲得量が増える', () => {
    const base = createInitialState();
    const state = {
      ...base,
      points: 20_000,
      totalPoints: 20_000,
      totalClicks: 1_000,
    };

    expect(getClickPower(state)).toBe(1);
    const afterMash = buyUpgrade(state, 'click_mash');
    expect(getClickPower(afterMash)).toBe(2);

    const afterCot = buyUpgrade(afterMash, 'finger_cot');
    expect(getClickPower(afterCot)).toBe(4);

    const afterClick = clickGame(afterCot);
    expect(afterClick.points).toBe(afterCot.points + 4);
    expect(afterClick.totalClicks).toBe(1_001);
  });

  it('全体倍率アップグレードが加算で反映される', () => {
    const base = createInitialState();
    const state = {
      ...base,
      points: 10_000_000,
      totalPoints: 10_000_000,
      buildings: { ...base.buildings, shelf: 1 }, // 1 pt/秒
    };

    let next = buyUpgrade(state, 'easy_mode'); // +10%
    next = buyUpgrade(next, 'digestion_declare'); // +15%
    next = buyUpgrade(next, 'sale_mute'); // +20%

    expect(canBuyUpgrade(next, 'sale_mute')).toBe(false);
    expect(getGlobalMultiplier(next)).toBeCloseTo(1.45);
    expect(getTotalProductionPerSecond(next)).toBeCloseTo(1.45);

    const afterTick = tickGame(next, 10);
    expect(afterTick.points).toBeCloseTo(next.points + 14.5);
  });
});
