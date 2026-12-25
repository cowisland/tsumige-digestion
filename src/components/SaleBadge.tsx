import { useGame } from '../game/GameContext';
import styles from './SaleBadge.module.css';

export function SaleBadge() {
  const { activeSaleBadge, claimSaleBadge } = useGame();

  if (!activeSaleBadge) {
    return null;
  }

  return (
    <button
      type="button"
      className={styles.badge}
      style={{
        left: `${activeSaleBadge.xPercent}%`,
        top: `${activeSaleBadge.yPercent}%`,
      }}
      onClick={claimSaleBadge}
    >
      <span className={styles.icon} aria-hidden="true">
        🏷️
      </span>
      <span className={styles.text}>セール中！</span>
    </button>
  );
}
