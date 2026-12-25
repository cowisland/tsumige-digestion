import { UPGRADES } from '../game/data';
import { canBuyUpgrade, isUpgradeUnlocked } from '../game/engine';
import { formatNumber } from '../game/format';
import { useGame } from '../game/GameContext';
import styles from './UpgradeList.module.css';

export function UpgradeList() {
  const { state, purchaseUpgrade } = useGame();

  const visibleUpgrades = UPGRADES.filter(
    (upgrade) => state.upgrades[upgrade.id] || isUpgradeUnlocked(state, upgrade.id),
  );

  if (visibleUpgrades.length === 0) {
    return (
      <section className={styles.empty} aria-label="アップグレード一覧">
        <p className={styles.emptyText}>
          条件を満たすとアップグレードが出現します。
        </p>
      </section>
    );
  }

  return (
    <section className={styles.section} aria-label="アップグレード一覧">
      <ul className={styles.list}>
        {visibleUpgrades.map((upgrade) => {
          const purchased = Boolean(state.upgrades[upgrade.id]);
          const affordable = canBuyUpgrade(state, upgrade.id);

          return (
            <li
              key={upgrade.id}
              className={`${styles.item} ${purchased ? styles.purchasedItem : ''}`}
            >
              <div className={styles.info}>
                <div className={styles.titleRow}>
                  <span className={styles.emoji} aria-hidden="true">
                    {upgrade.emoji}
                  </span>
                  <span className={styles.name}>{upgrade.name}</span>
                  {purchased && <span className={styles.badge}>購入済み</span>}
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
