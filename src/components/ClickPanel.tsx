import { getClickPower } from '../game/engine';
import { useGame } from '../game/GameContext';
import { formatNumber } from '../game/format';
import styles from './ClickPanel.module.css';

export function ClickPanel() {
  const { state, playClick } = useGame();
  const clickPower = getClickPower(state);

  return (
    <section className={styles.panel} aria-label="プレイパネル">
      <div className={styles.visual}>🎮</div>
      <p className={styles.lead}>今日も積みゲーを1本消化しよう</p>
      <button type="button" className={styles.playButton} onClick={playClick}>
        ゲームをプレイ
        <span className={styles.clickGain}>+{formatNumber(clickPower)} 消化ポイント</span>
      </button>
      <dl className={styles.stats}>
        <div className={styles.statItem}>
          <dt>累計クリック</dt>
          <dd>{formatNumber(state.totalClicks)} 回</dd>
        </div>
        <div className={styles.statItem}>
          <dt>累計獲得</dt>
          <dd>{formatNumber(state.totalPoints)} pt</dd>
        </div>
      </dl>
    </section>
  );
}
