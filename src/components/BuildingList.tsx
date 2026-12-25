import { BUILDINGS } from '../game/data';
import { canBuyBuilding, getBuildingCost, getBuildingProduction } from '../game/engine';
import { formatNumber, formatProduction } from '../game/format';
import { useGame } from '../game/GameContext';
import styles from './BuildingList.module.css';

export function BuildingList() {
  const { state, purchaseBuilding } = useGame();

  return (
    <section className={styles.panel} aria-label="設備リスト">
      <h2 className={styles.heading}>設備</h2>
      <ul className={styles.list}>
        {BUILDINGS.map((building) => {
          const owned = state.buildings[building.id] ?? 0;
          const nextCost = getBuildingCost(building.id, owned);
          const totalProduction = getBuildingProduction(building.id, owned);
          const affordable = canBuyBuilding(state, building.id);

          return (
            <li key={building.id} className={styles.item}>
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
                  <span>基礎: +{formatProduction(building.baseProduction)} /秒</span>
                  <span>合計: +{formatProduction(totalProduction)} /秒</span>
                </div>
              </div>
              <button
                type="button"
                className={styles.buyButton}
                disabled={!affordable}
                onClick={() => purchaseBuilding(building.id)}
              >
                <span className={styles.buyLabel}>購入</span>
                <span className={styles.cost}>{formatNumber(nextCost)} pt</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
