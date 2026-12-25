import { useState } from 'react';
import {
  calculatePrestigeGain,
  canPrestige,
  getPointsForNextTrophy,
  getTrophyMultiplier,
} from '../game/engine';
import { formatNumber } from '../game/format';
import { useGame } from '../game/GameContext';
import styles from './PrestigePanel.module.css';

export function PrestigePanel() {
  const { state, executePrestige } = useGame();
  const [confirmOpen, setConfirmOpen] = useState(false);

  const gainTrophies = calculatePrestigeGain(state.runTotalPoints);
  const currentMultiplier = getTrophyMultiplier(state.trophies);
  const nextMultiplier = getTrophyMultiplier(state.trophies + gainTrophies);
  const pointsToNext = getPointsForNextTrophy(state.runTotalPoints);
  const prestigeReady = canPrestige(state);

  const handleConfirm = () => {
    executePrestige();
    setConfirmOpen(false);
  };

  return (
    <section className={styles.section} aria-label="転生パネル">
      <div className={styles.headerBox}>
        <h2 className={styles.heading}>新作ラッシュ（転生）</h2>
        <p className={styles.lead}>
          周回累計獲得 1,000,000 pt 以上で転生し、永続ボーナスを持つトロフィーを獲得できます。
        </p>
      </div>

      <dl className={styles.statsGrid}>
        <div className={styles.statCard}>
          <dt>現在のトロフィー</dt>
          <dd>🏆 {formatNumber(state.trophies)} 個</dd>
        </div>
        <div className={styles.statCard}>
          <dt>転生で得られるトロフィー</dt>
          <dd className={prestigeReady ? styles.highlight : ''}>
            +{formatNumber(gainTrophies)} 個
          </dd>
        </div>
        <div className={styles.statCard}>
          <dt>倍率の変化</dt>
          <dd>
            ×{currentMultiplier.toFixed(2)} → ×{nextMultiplier.toFixed(2)}
          </dd>
        </div>
        <div className={styles.statCard}>
          <dt>次のトロフィーまで</dt>
          <dd>あと {formatNumber(pointsToNext)} pt</dd>
        </div>
      </dl>

      <div className={styles.meta}>
        <span>この周回の累計獲得: {formatNumber(state.runTotalPoints)} pt</span>
        <span>転生回数: {formatNumber(state.prestigeCount)} 回</span>
      </div>

      <button
        type="button"
        className={styles.prestigeButton}
        disabled={!prestigeReady}
        onClick={() => setConfirmOpen(true)}
      >
        新作ラッシュを実行する
      </button>

      {confirmOpen && (
        <div
          className={styles.backdrop}
          role="dialog"
          aria-modal="true"
          aria-labelledby="prestige-confirm-title"
        >
          <div className={styles.dialog}>
            <h3 id="prestige-confirm-title" className={styles.dialogTitle}>
              新作ラッシュの確認
            </h3>
            <p className={styles.dialogGain}>
              獲得トロフィー: <strong>+{formatNumber(gainTrophies)} 個</strong>（倍率 ×
              {currentMultiplier.toFixed(2)} → ×{nextMultiplier.toFixed(2)}）
            </p>
            <div className={styles.resetListBox}>
              <p className={styles.resetListTitle}>リセットされるもの</p>
              <ul className={styles.resetList}>
                <li>現在の消化ポイント</li>
                <li>所有している設備すべて</li>
                <li>購入済みアップグレードすべて</li>
                <li>この周回の累計獲得</li>
              </ul>
            </div>
            <p className={styles.keepNote}>
              ※ トロフィー・実績・累計クリック数・転生回数・全期間の累計獲得は保持されます。
            </p>
            <div className={styles.dialogActions}>
              <button
                type="button"
                className={styles.confirmButton}
                onClick={handleConfirm}
              >
                転生する
              </button>
              <button
                type="button"
                className={styles.cancelButton}
                onClick={() => setConfirmOpen(false)}
              >
                キャンセル
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
