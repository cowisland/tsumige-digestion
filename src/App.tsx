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
import { canBuyUpgrade, canPrestige, getTotalProductionPerSecond } from './game/engine';
import { formatNumber, formatProduction } from './game/format';
import { GameProvider, useGame } from './game/GameContext';
import styles from './App.module.css';

type RightTab = 'buildings' | 'upgrades' | 'prestige' | 'achievements';

function GameLayout() {
  const { state, soundSettings, toggleBgm, toggleSe } = useGame();
  const [activeTab, setActiveTab] = useState<RightTab>('buildings');
  const totalSpeed = getTotalProductionPerSecond(state);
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
          <div className={styles.summaryItem}>
            <span className={styles.summaryLabel}>消化速度</span>
            <span className={styles.summaryValue}>{formatProduction(totalSpeed)} pt/秒</span>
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
