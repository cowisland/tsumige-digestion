import { useState } from 'react';
import { BuildingList } from './components/BuildingList';
import { ClickPanel } from './components/ClickPanel';
import { OfflineDialog } from './components/OfflineDialog';
import { SettingsPanel } from './components/SettingsPanel';
import { UpgradeList } from './components/UpgradeList';
import { UPGRADES } from './game/data';
import { canBuyUpgrade, getTotalProductionPerSecond } from './game/engine';
import { formatNumber, formatProduction } from './game/format';
import { GameProvider, useGame } from './game/GameContext';
import styles from './App.module.css';

type RightTab = 'buildings' | 'upgrades';

function GameLayout() {
  const { state } = useGame();
  const [activeTab, setActiveTab] = useState<RightTab>('buildings');
  const totalSpeed = getTotalProductionPerSecond(state);
  const buyableUpgradeCount = UPGRADES.filter((u) => canBuyUpgrade(state, u.id)).length;

  return (
    <div className={styles.container}>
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
          </div>

          {activeTab === 'buildings' ? <BuildingList /> : <UpgradeList />}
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
