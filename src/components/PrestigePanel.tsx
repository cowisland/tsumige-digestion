import { useState } from 'react';
import {
  calculatePrestigeGain,
  canPrestige,
  getMedalMultiplier,
  getPointsForNextMedal,
} from '../game/engine';
import { formatNumber } from '../game/format';
import { useGame } from '../game/GameContext';
import styles from './PrestigePanel.module.css';

export function PrestigePanel() {
  const { state, executePrestige } = useGame();
  const [confirmOpen, setConfirmOpen] = useState(false);

  const gainMedals = calculatePrestigeGain(state.runTotalPoints);
  const currentMultiplier = getMedalMultiplier(state.medals);
  const nextMultiplier = getMedalMultiplier(state.medals + gainMedals);
  const pointsToNext = getPointsForNextMedal(state.runTotalPoints);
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
          周回累計獲得 1,000,000 pt 以上で転生し、永続ボーナス（1枚あたり +10%）を持つクリアメダルを獲得できます。
          1周目は自動プレイ装置までで初転生し、2周目以降にクリアメダル倍率を活かしてAI・時間拡張ルーム・並行世界プレイヤーを解放していくのがおすすめです。
        </p>
      </div>

      <dl className={styles.statsGrid}>
        <div className={styles.statCard}>
          <dt>現在のクリアメダル</dt>
          <dd>🏅 {formatNumber(state.medals)} 個</dd>
        </div>
        <div className={styles.statCard}>
          <dt>転生で得られるクリアメダル</dt>
          <dd className={prestigeReady ? styles.highlight : ''}>
            +{formatNumber(gainMedals)} 個
          </dd>
        </div>
        <div className={styles.statCard}>
          <dt>倍率の変化</dt>
          <dd>
            ×{currentMultiplier.toFixed(2)} → ×{nextMultiplier.toFixed(2)}
          </dd>
        </div>
        <div className={styles.statCard}>
          <dt>次のクリアメダルまで</dt>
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
              獲得クリアメダル: <strong>+{formatNumber(gainMedals)} 個</strong>（倍率 ×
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
              ※ クリアメダル・実績・累計クリック数・転生回数・全期間の累計獲得は保持されます。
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
