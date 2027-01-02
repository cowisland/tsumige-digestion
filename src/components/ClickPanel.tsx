import { useRef, useState } from 'react';
import {
  getClickPower,
  getPointsForNextStackLevel,
  getStackHeight,
} from '../game/engine';
import { useGame } from '../game/GameContext';
import { formatNumber } from '../game/format';
import { RoomScene } from './RoomScene';
import { SaleBadge } from './SaleBadge';
import styles from './ClickPanel.module.css';

interface FloatingGain {
  id: number;
  amount: number;
  offsetX: number;
}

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
  const [isJumping, setIsJumping] = useState(false);

  const stackCount = getStackHeight(state.runTotalPoints);
  const pointsToNextStack = getPointsForNextStackLevel(state.runTotalPoints);

  const handleClick = () => {
    playClick();

    floatSeqRef.current += 1;
    const id = floatSeqRef.current;
    const offsetX = ((id % 5) - 2) * 16;
    setFloatingGains((prev) => [...prev, { id, amount: clickPower, offsetX }]);
    setIsJumping(true);

    window.setTimeout(() => {
      setFloatingGains((prev) => prev.filter((item) => item.id !== id));
    }, 700);

    window.setTimeout(() => {
      setIsJumping(false);
    }, 220);
  };

  return (
    <section className={styles.panel} aria-label="プレイパネル">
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

      <div className={styles.roomWrap}>
        <SaleBadge />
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
        <button
          type="button"
          className={styles.roomButton}
          onClick={handleClick}
          aria-label={`ゲームをプレイ（+${formatNumber(clickPower)} 消化ポイント）`}
        >
          <RoomScene isJumping={isJumping} />
          <span className={styles.clickHint}>
            クリックでプレイ（+{formatNumber(clickPower)} pt）
          </span>
        </button>
      </div>

      <div className={styles.stackBox} aria-label="クリアの山">
        <div className={styles.stackHeader}>
          <span>クリアの山</span>
          <span className={styles.stackLevel}>
            高さ {stackCount}段・消化速度+{stackCount}%
          </span>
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
