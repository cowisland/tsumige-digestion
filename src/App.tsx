import { BuildingList } from './components/BuildingList';
import { ClickPanel } from './components/ClickPanel';
import { getTotalProductionPerSecond } from './game/engine';
import { formatNumber, formatProduction } from './game/format';
import { GameProvider, useGame } from './game/GameContext';
import styles from './App.module.css';

function GameLayout() {
  const { state } = useGame();
  const totalProduction = getTotalProductionPerSecond(state);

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
            <span className={styles.summaryLabel}>生産</span>
            <span className={styles.summaryValue}>{formatProduction(totalProduction)} /秒</span>
          </div>
        </div>
      </header>

      <main className={styles.main}>
        <ClickPanel />
        <BuildingList />
      </main>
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
