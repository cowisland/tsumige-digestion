import { useState } from 'react';
import { BUILDINGS } from '../game/data';
import {
  canBuyBuilding,
  getBuildingProduction,
  getBuildingUnitProduction,
  getBulkBuildingCost,
  getMilestoneMultiplier,
  getNextMilestone,
  isBuildingUnlocked,
  type BuyAmount,
} from '../game/engine';
import { formatNumber, formatProduction } from '../game/format';
import { useGame } from '../game/GameContext';
import styles from './BuildingList.module.css';

export function BuildingList() {
  const { state, purchaseBuilding } = useGame();
  const [buyAmount, setBuyAmount] = useState<BuyAmount>(1);

  return (
    <section className={styles.section} aria-label="設備リスト">
      <div className={styles.toolbar}>
        <span className={styles.toolbarLabel}>購入数</span>
        <div className={styles.amountToggle} role="group" aria-label="購入数の切り替え">
          <button
            type="button"
            className={`${styles.amountButton} ${buyAmount === 1 ? styles.amountActive : ''}`}
            onClick={() => setBuyAmount(1)}
          >
            x1
          </button>
          <button
            type="button"
            className={`${styles.amountButton} ${buyAmount === 10 ? styles.amountActive : ''}`}
            onClick={() => setBuyAmount(10)}
          >
            x10
          </button>
        </div>
      </div>

      <ul className={styles.list}>
        {BUILDINGS.map((building) => {
          const unlocked = isBuildingUnlocked(state, building.id);
          const owned = state.buildings[building.id] ?? 0;

          if (!unlocked) {
            return (
              <li key={building.id} className={`${styles.item} ${styles.lockedItem}`}>
                <div className={styles.info}>
                  <div className={styles.titleRow}>
                    <span className={`${styles.emoji} ${styles.silhouette}`} aria-hidden="true">
                      ❓
                    </span>
                    <span className={styles.name}>？？？</span>
                  </div>
                  <p className={styles.flavor}>未解放の設備です</p>
                </div>
                <button type="button" className={styles.buyButton} disabled>
                  <span className={styles.buyLabel}>未解放</span>
                  <span className={styles.cost}>---</span>
                </button>
              </li>
            );
          }

          const cost = getBulkBuildingCost(building.id, owned, buyAmount);
          const unitSpeed = getBuildingUnitProduction(state, building.id);
          const totalSpeed = getBuildingProduction(state, building.id);
          const affordable = canBuyBuilding(state, building.id, buyAmount);
          const milestoneMult = getMilestoneMultiplier(owned);
          const nextMilestone = getNextMilestone(owned);
          const progressRatio = nextMilestone
            ? Math.min(100, Math.round((owned / nextMilestone.target) * 100))
            : 100;

          return (
            <li
              key={building.id}
              className={`${styles.item} ${affordable ? styles.affordableItem : ''}`}
            >
              <div className={styles.info}>
                <div className={styles.titleRow}>
                  <span className={styles.emoji} aria-hidden="true">
                    {building.emoji}
                  </span>
                  <span className={styles.name}>{building.name}</span>
                  <span className={styles.owned}>所持: {formatNumber(owned)}</span>
                </div>
                <p className={styles.flavor}>{building.flavor}</p>
                <div className={styles.metrics}>
                  <span>1台あたり {formatProduction(unitSpeed)} pt/秒</span>
                  <span>合計 {formatProduction(totalSpeed)} pt/秒</span>
                </div>
                <div className={styles.milestoneBox}>
                  <p className={styles.milestone}>
                    {nextMilestone
                      ? `自動強化(現在 ×${milestoneMult}) 次の×2まで あと${nextMilestone.remaining}台 (${owned}/${nextMilestone.target})`
                      : `自動強化(最大 ×${milestoneMult}) 全達成`}
                  </p>
                  <div className={styles.progressTrack} aria-hidden="true">
                    <div
                      className={styles.progressFill}
                      style={{ width: `${progressRatio}%` }}
                    />
                  </div>
                </div>
              </div>
              <button
                type="button"
                className={styles.buyButton}
                disabled={!affordable}
                onClick={() => purchaseBuilding(building.id, buyAmount)}
              >
                <span className={styles.buyLabel}>
                  {buyAmount === 1 ? '購入' : `x${buyAmount} 購入`}
                </span>
                <span className={styles.cost}>{formatNumber(cost)} pt</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
