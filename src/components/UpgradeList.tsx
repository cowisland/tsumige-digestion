import {
  canBuyUpgrade,
  getSortedUpgrades,
  isUpgradeUnlocked,
} from '../game/engine';
import { formatNumber } from '../game/format';
import { useGame } from '../game/GameContext';
import styles from './UpgradeList.module.css';

export function UpgradeList() {
  const { state, purchaseUpgrade } = useGame();
  const sortedUpgrades = getSortedUpgrades(state);

  return (
    <section className={styles.section} aria-label="アップグレード一覧">
      <ul className={styles.list}>
        {sortedUpgrades.map((upgrade) => {
          const purchased = Boolean(state.upgrades[upgrade.id]);
          const unlocked = isUpgradeUnlocked(state, upgrade.id);
          const affordable = canBuyUpgrade(state, upgrade.id);

          const itemClass = purchased
            ? styles.purchasedItem
            : affordable
              ? styles.affordableItem
              : !unlocked
                ? styles.lockedItem
                : '';

          return (
            <li key={upgrade.id} className={`${styles.item} ${itemClass}`}>
              <div className={styles.info}>
                <div className={styles.titleRow}>
                  <span className={styles.emoji} aria-hidden="true">
                    {upgrade.emoji}
                  </span>
                  <span className={styles.name}>{upgrade.name}</span>
                  {purchased && <span className={styles.badge}>購入済み</span>}
                  {!purchased && !unlocked && (
                    <span className={styles.lockedBadge}>条件未達成</span>
                  )}
                </div>
                <p className={styles.effect}>{upgrade.effectText}</p>
                <p className={styles.condition}>解放条件: {upgrade.conditionText}</p>
              </div>

              {purchased ? (
                <div className={styles.doneLabel}>適用中</div>
              ) : (
                <button
                  type="button"
                  className={styles.buyButton}
                  disabled={!affordable}
                  onClick={() => purchaseUpgrade(upgrade.id)}
                >
                  <span className={styles.buyLabel}>購入</span>
                  <span className={styles.cost}>{formatNumber(upgrade.cost)} pt</span>
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
