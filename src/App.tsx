import { useEffect, useState } from 'react';
import { AchievementList } from './components/AchievementList';
import { AchievementToast } from './components/AchievementToast';
import { BuildingList } from './components/BuildingList';
import { ClickPanel } from './components/ClickPanel';
import { OfflineDialog } from './components/OfflineDialog';
import { PrestigePanel } from './components/PrestigePanel';
import { SettingsPanel } from './components/SettingsPanel';
import { UpgradeList } from './components/UpgradeList';
import { UPGRADES } from './game/data';
import {
  canBuyUpgrade,
  canPrestige,
  getProductionBreakdown,
  getTotalProductionPerSecond,
} from './game/engine';
import { formatNumber, formatProduction } from './game/format';
import { GameProvider, useGame } from './game/GameContext';
import styles from './App.module.css';

type RightTab = 'buildings' | 'upgrades' | 'prestige' | 'achievements';

function GameLayout() {
  const { state, soundSettings, toggleBgm, toggleSe } = useGame();
  const [activeTab, setActiveTab] = useState<RightTab>('buildings');
  const [breakdownPinned, setBreakdownPinned] = useState(false);
  const [breakdownHover, setBreakdownHover] = useState(false);
  const totalSpeed = getTotalProductionPerSecond(state);
  const breakdown = getProductionBreakdown(state);
  const breakdownOpen = breakdownPinned || breakdownHover;
  const buyableUpgradeCount = UPGRADES.filter((u) => canBuyUpgrade(state, u.id)).length;
  const prestigeReady = canPrestige(state);
  const themeIndex = state.prestigeCount % 4;

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', String(themeIndex));
  }, [themeIndex]);

  return (
    <div className={styles.container}>
      <AchievementToast />

      <header className={styles.header}>
        <h1 className={styles.title}>積みゲー消化大作戦</h1>
        <div className={styles.summary}>
          <div className={styles.summaryItem}>
            <span className={styles.summaryLabel}>消化ポイント</span>
            <span className={styles.summaryValue}>{formatNumber(state.points)}</span>
          </div>
          <div
            className={styles.speedWrap}
            onMouseEnter={() => setBreakdownHover(true)}
            onMouseLeave={() => setBreakdownHover(false)}
          >
            <button
              type="button"
              className={styles.speedTrigger}
              onClick={() => setBreakdownPinned((prev) => !prev)}
              aria-expanded={breakdownOpen}
              aria-label="消化速度の内訳を表示"
            >
              <span className={styles.summaryLabel}>消化速度</span>
              <span className={styles.summaryValue}>{formatProduction(totalSpeed)} pt/秒</span>
              <span className={styles.infoIcon} aria-hidden="true">
                ⓘ
              </span>
            </button>

            {breakdownOpen && (
              <div className={styles.breakdownPopover} role="region" aria-label="消化速度の内訳">
                <div className={styles.breakdownTitle}>消化速度の内訳</div>
                <dl className={styles.breakdownList}>
                  <div className={styles.breakdownRow}>
                    <dt>設備合計</dt>
                    <dd>{formatProduction(breakdown.baseBuildingSpeed)} pt/秒</dd>
                  </div>
                  <div className={styles.breakdownRow}>
                    <dt>全体アップグレード</dt>
                    <dd>
                      +{Math.round((breakdown.globalUpgradeMultiplier - 1) * 100)}%（×
                      {breakdown.globalUpgradeMultiplier.toFixed(2)}）
                    </dd>
                  </div>
                  <div className={styles.breakdownRow}>
                    <dt>クリアメダル倍率</dt>
                    <dd>×{breakdown.medalMultiplier.toFixed(2)}</dd>
                  </div>
                  <div className={styles.breakdownRow}>
                    <dt>クリアの山ボーナス</dt>
                    <dd>+{Math.round((breakdown.clearMountainMultiplier - 1) * 100)}%</dd>
                  </div>
                  <div className={styles.breakdownRow}>
                    <dt>実績ボーナス</dt>
                    <dd>+{Math.round((breakdown.achievementMultiplier - 1) * 100)}%</dd>
                  </div>
                  {breakdown.feverMultiplier > 1 && (
                    <div className={`${styles.breakdownRow} ${styles.breakdownFever}`}>
                      <dt>フィーバー</dt>
                      <dd>×{breakdown.feverMultiplier}</dd>
                    </div>
                  )}
                  <div className={`${styles.breakdownRow} ${styles.breakdownTotal}`}>
                    <dt>最終消化速度</dt>
                    <dd>{formatProduction(breakdown.totalSpeed)} pt/秒</dd>
                  </div>
                </dl>
              </div>
            )}
          </div>
          <div className={styles.summaryItem}>
            <span className={styles.summaryLabel}>クリアメダル</span>
            <span className={styles.summaryValue}>🏅 {formatNumber(state.medals)}</span>
          </div>
          <div className={styles.soundControls} aria-label="サウンド設定">
            <button
              type="button"
              className={`${styles.soundButton} ${soundSettings.bgmEnabled ? styles.soundOn : styles.soundOff}`}
              onClick={toggleBgm}
              aria-pressed={soundSettings.bgmEnabled}
            >
              🎵 BGM {soundSettings.bgmEnabled ? 'ON' : 'OFF'}
            </button>
            <button
              type="button"
              className={`${styles.soundButton} ${soundSettings.seEnabled ? styles.soundOn : styles.soundOff}`}
              onClick={toggleSe}
              aria-pressed={soundSettings.seEnabled}
            >
              🔊 SE {soundSettings.seEnabled ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>
      </header>

      <main className={styles.main}>
        <ClickPanel />

        <div className={styles.rightPanel}>
          <div className={styles.tabs} role="tablist" aria-label="メニュー切り替え">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'buildings'}
              className={`${styles.tabButton} ${activeTab === 'buildings' ? styles.tabActive : ''}`}
              onClick={() => setActiveTab('buildings')}
            >
              設備
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'upgrades'}
              className={`${styles.tabButton} ${activeTab === 'upgrades' ? styles.tabActive : ''}`}
              onClick={() => setActiveTab('upgrades')}
            >
              アップグレード
              {buyableUpgradeCount > 0 && (
                <span className={styles.tabBadge}>{buyableUpgradeCount}</span>
              )}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'prestige'}
              className={`${styles.tabButton} ${activeTab === 'prestige' ? styles.tabActive : ''}`}
              onClick={() => setActiveTab('prestige')}
            >
              転生
              {prestigeReady && <span className={styles.tabBadge}>!</span>}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'achievements'}
              className={`${styles.tabButton} ${activeTab === 'achievements' ? styles.tabActive : ''}`}
              onClick={() => setActiveTab('achievements')}
            >
              実績
            </button>
          </div>

          {activeTab === 'buildings' && <BuildingList />}
          {activeTab === 'upgrades' && <UpgradeList />}
          {activeTab === 'prestige' && <PrestigePanel />}
          {activeTab === 'achievements' && <AchievementList />}
        </div>
      </main>

      <SettingsPanel />
      <OfflineDialog />
    </div>
  );
}

export function App() {
  return (
    <GameProvider>
      <GameLayout />
    </GameProvider>
  );
}

export default App;
