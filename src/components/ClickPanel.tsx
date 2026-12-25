import { useRef, useState } from 'react';
import {
  getClickPower,
  getPointsForNextStackLevel,
  getStackHeight,
} from '../game/engine';
import { useGame } from '../game/GameContext';
import { formatNumber } from '../game/format';
import styles from './ClickPanel.module.css';

interface FloatingGain {
  id: number;
  amount: number;
  offsetX: number;
}

const STACK_COLORS = [
  '#38bdf8',
  '#f472b6',
  '#fbbf24',
  '#4ade80',
  '#a78bfa',
  '#fb7185',
  '#2dd4bf',
  '#f97316',
];

function formatRemaining(seconds: number): string {
  const ceil = Math.ceil(seconds);
  if (ceil < 60) {
    return `${ceil}秒`;
  }
  const min = Math.floor(ceil / 60);
  const sec = ceil % 60;
  return `${min}分${sec.toString().padStart(2, '0')}秒`;
}

export function ClickPanel() {
  const { state, playClick } = useGame();
  const clickPower = getClickPower(state);
  const floatSeqRef = useRef(0);
  const [floatingGains, setFloatingGains] = useState<FloatingGain[]>([]);
  const [isJiggling, setIsJiggling] = useState(false);

  const stackCount = getStackHeight(state.runTotalPoints);
  const pointsToNextStack = getPointsForNextStackLevel(state.runTotalPoints);

  const handleClick = () => {
    playClick();

    floatSeqRef.current += 1;
    const id = floatSeqRef.current;
    const offsetX = ((id % 5) - 2) * 14;
    setFloatingGains((prev) => [...prev, { id, amount: clickPower, offsetX }]);
    setIsJiggling(true);

    window.setTimeout(() => {
      setFloatingGains((prev) => prev.filter((item) => item.id !== id));
    }, 700);

    window.setTimeout(() => {
      setIsJiggling(false);
    }, 150);
  };

  return (
    <section className={styles.panel} aria-label="プレイパネル">
      <div className={`${styles.visual} ${isJiggling ? styles.visualJiggle : ''}`}>🎮</div>
      <p className={styles.lead}>今日も積みゲーを1本消化しよう</p>

      {(state.feverRemainingSeconds > 0 || state.clickBoostRemainingSeconds > 0) && (
        <div className={styles.buffs} aria-label="発動中の効果">
          {state.feverRemainingSeconds > 0 && (
            <span className={styles.buffFever}>
              🔥 フィーバー ×7（残り {formatRemaining(state.feverRemainingSeconds)}）
            </span>
          )}
          {state.clickBoostRemainingSeconds > 0 && (
            <span className={styles.buffStack}>
              📚 積み増し クリック×10（残り {formatRemaining(state.clickBoostRemainingSeconds)}）
            </span>
          )}
        </div>
      )}

      <div className={styles.buttonWrap}>
        {floatingGains.map((item) => (
          <span
            key={item.id}
            className={styles.floatingText}
            style={{ marginLeft: `${item.offsetX}px` }}
            aria-hidden="true"
          >
            +{formatNumber(item.amount)}
          </span>
        ))}
        <button type="button" className={styles.playButton} onClick={handleClick}>
          ゲームをプレイ
          <span className={styles.clickGain}>+{formatNumber(clickPower)} 消化ポイント</span>
        </button>
      </div>

      <div className={styles.stackBox} aria-label="積みゲーの山">
        <div className={styles.stackHeader}>
          <span>積みゲーの山</span>
          <span className={styles.stackLevel}>高さ {stackCount} 段</span>
        </div>
        <div className={styles.stackStage}>
          {stackCount === 0 ? (
            <span className={styles.stackEmpty}>まだ積みはありません</span>
          ) : (
            <div className={styles.stackTower}>
              {Array.from({ length: stackCount }).map((_, idx) => (
                <div
                  key={idx}
                  className={styles.stackLayer}
                  style={{
                    backgroundColor: STACK_COLORS[idx % STACK_COLORS.length],
                    width: `${94 - idx * 2}%`,
                  }}
                />
              ))}
            </div>
          )}
        </div>
        <p className={styles.stackNext}>
          {pointsToNextStack === null
            ? '最大高さ（20段）到達！'
            : `次の段まで あと${formatNumber(pointsToNextStack)}pt`}
        </p>
      </div>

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
