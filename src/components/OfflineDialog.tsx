import { formatNumber } from '../game/format';
import { useGame } from '../game/GameContext';
import styles from './OfflineDialog.module.css';

export function OfflineDialog() {
  const { offlineReward, dismissOfflineReward } = useGame();

  if (!offlineReward) {
    return null;
  }

  return (
    <div className={styles.backdrop} role="dialog" aria-modal="true" aria-labelledby="offline-title">
      <div className={styles.dialog}>
        <h2 id="offline-title" className={styles.title}>
          おかえりなさい！
        </h2>
        <p className={styles.message}>
          おかえり！ 留守中に <strong>{formatNumber(offlineReward.gained)} pt</strong> 消化したよ
        </p>
        <button type="button" className={styles.closeButton} onClick={dismissOfflineReward}>
          受け取る
        </button>
      </div>
    </div>
  );
}
