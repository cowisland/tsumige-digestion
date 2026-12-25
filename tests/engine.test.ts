import { describe, expect, it } from 'vitest';
import {
  buyBuilding,
  canBuyBuilding,
  clickGame,
  createInitialState,
  getBuildingCost,
  getBuildingProduction,
  getTotalProductionPerSecond,
  tickGame,
} from '../src/game/engine';

describe('コスト計算 (getBuildingCost)', () => {
  it('初期コストは定義どおりになる', () => {
    expect(getBuildingCost('wiki', 0)).toBe(15);
    expect(getBuildingCost('shelf', 0)).toBe(100);
    expect(getBuildingCost('chair', 0)).toBe(1100);
  });

  it('所持数に応じて1.15倍（切り上げ）で増加する', () => {
    // 15 * 1.15 = 17.25 -> 18
    expect(getBuildingCost('wiki', 1)).toBe(18);
    // 15 * 1.15^2 = 19.8375 -> 20
    expect(getBuildingCost('wiki', 2)).toBe(20);
    // 100 * 1.15 = 115
    expect(getBuildingCost('shelf', 1)).toBe(115);
    // 1100 * 1.15 = 1265
    expect(getBuildingCost('chair', 1)).toBe(1265);
  });
});

describe('生産計算 (getBuildingProduction / getTotalProductionPerSecond)', () => {
  it('初期状態の合計生産/秒は0', () => {
    const state = createInitialState();
    expect(getTotalProductionPerSecond(state)).toBe(0);
  });

  it('設備ごとの生産量と合計生産量が正しく計算される', () => {
    const state = {
      ...createInitialState(),
      buildings: {
        wiki: 3, // 0.1 * 3 = 0.3
        shelf: 2, // 1 * 2 = 2
        chair: 1, // 8 * 1 = 8
      },
    };

    expect(getBuildingProduction('wiki', 3)).toBeCloseTo(0.3);
    expect(getBuildingProduction('shelf', 2)).toBe(2);
    expect(getBuildingProduction('chair', 1)).toBe(8);
    expect(getTotalProductionPerSecond(state)).toBeCloseTo(10.3);
  });
});

describe('クリック・購入・経過時間生産', () => {
  it('クリックで消化ポイントと統計が1増える', () => {
    const initial = createInitialState();
    const after = clickGame(initial);

    expect(after.points).toBe(1);
    expect(after.totalPoints).toBe(1);
    expect(after.totalClicks).toBe(1);
  });

  it('ポイントが足りれば設備を購入でき、ポイント消費と所持数増加が行われる', () => {
    const state = {
      ...createInitialState(),
      points: 20,
      totalPoints: 20,
    };

    expect(canBuyBuilding(state, 'wiki')).toBe(true);
    expect(canBuyBuilding(state, 'shelf')).toBe(false);

    const next = buyBuilding(state, 'wiki');
    expect(next.points).toBe(5);
    expect(next.buildings.wiki).toBe(1);
    expect(canBuyBuilding(next, 'wiki')).toBe(false);
  });

  it('ポイント不足時は購入しても状態が変わらない', () => {
    const state = {
      ...createInitialState(),
      points: 14,
    };

    const next = buyBuilding(state, 'wiki');
    expect(next).toBe(state);
  });

  it('経過時間に応じて自動生産が加算される', () => {
    const state = {
      ...createInitialState(),
      buildings: {
        wiki: 0,
        shelf: 2, // 2 /秒
        chair: 1, // 8 /秒 -> 合計 10 /秒
      },
    };

    const next = tickGame(state, 0.5);
    expect(next.points).toBeCloseTo(5);
    expect(next.totalPoints).toBeCloseTo(5);
  });

  it('経過時間が0以下の場合は状態が変化しない', () => {
    const state = {
      ...createInitialState(),
      buildings: { wiki: 1, shelf: 0, chair: 0 },
    };

    expect(tickGame(state, 0)).toBe(state);
    expect(tickGame(state, -1)).toBe(state);
  });
});
