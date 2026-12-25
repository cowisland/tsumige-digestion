import { ACHIEVEMENT_MAP } from '../game/data';
import { useGame } from '../game/GameContext';
import styles from './AchievementToast.module.css';

export function AchievementToast() {
  const { toasts, dismissToast } = useGame();

  if (toasts.length === 0) {
    return null;
  }

  return (
    <div className={styles.container} aria-live="polite" aria-label="通知">
      {toasts.map((toast) => {
        if (toast.kind === 'sale') {
          return (
            <div key={toast.key} className={`${styles.toast} ${styles.saleToast}`} role="status">
              <span className={styles.emoji} aria-hidden="true">
                🏷️
              </span>
              <div className={styles.textBox}>
                <span className={styles.saleLabel}>{toast.title}</span>
                <span className={styles.name}>{toast.message}</span>
              </div>
              <button
                type="button"
                className={styles.closeButton}
                aria-label="通知を閉じる"
                onClick={() => dismissToast(toast.key)}
              >
                ×
              </button>
            </div>
          );
        }

        const def = ACHIEVEMENT_MAP[toast.id];
        return (
          <div key={toast.key} className={styles.toast} role="status">
            <span className={styles.emoji} aria-hidden="true">
              {def.emoji}
            </span>
            <div className={styles.textBox}>
              <span className={styles.label}>実績解除！</span>
              <span className={styles.name}>{def.name}</span>
            </div>
            <button
              type="button"
              className={styles.closeButton}
              aria-label="通知を閉じる"
              onClick={() => dismissToast(toast.key)}
            >
              ×
            </button>
          </div>
        );
      })}
    </div>
  );
}
