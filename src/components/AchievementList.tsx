import { ACHIEVEMENTS } from '../game/data';
import { useGame } from '../game/GameContext';
import styles from './AchievementList.module.css';

export function AchievementList() {
  const { state } = useGame();
  const unlockedCount = ACHIEVEMENTS.filter((a) => state.achievements[a.id]).length;

  return (
    <section className={styles.section} aria-label="実績一覧">
      <div className={styles.summary}>
        <span>実績ボーナス</span>
        <strong>
          消化速度+{unlockedCount}%（達成 {unlockedCount} / {ACHIEVEMENTS.length}）
        </strong>
      </div>

      <ul className={styles.list}>
        {ACHIEVEMENTS.map((achievement) => {
          const unlocked = Boolean(state.achievements[achievement.id]);

          return (
            <li
              key={achievement.id}
              className={`${styles.item} ${unlocked ? styles.unlockedItem : styles.lockedItem}`}
            >
              <span className={styles.emoji} aria-hidden="true">
                {unlocked ? achievement.emoji : '🔒'}
              </span>
              <div className={styles.info}>
                <div className={styles.titleRow}>
                  <span className={styles.name}>{unlocked ? achievement.name : '？？？'}</span>
                  {unlocked && <span className={styles.badge}>達成</span>}
                </div>
                <p className={styles.description}>
                  {unlocked ? achievement.description : '条件は未公開です'}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
