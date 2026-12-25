import {
  createContext,
  useContext,
  useEffect,
  useReducer,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { type BuildingId, type UpgradeId } from './data';
import {
  buyBuilding,
  buyUpgrade,
  clickGame,
  createInitialState,
  tickGame,
  type BuyAmount,
  type GameState,
} from './engine';
import {
  clearStorage,
  exportSaveString,
  importSaveString,
  loadFromStorage,
  saveToStorage,
} from './save';

type GameAction =
  | { type: 'CLICK' }
  | { type: 'BUY_BUILDING'; buildingId: BuildingId; amount: BuyAmount }
  | { type: 'BUY_UPGRADE'; upgradeId: UpgradeId }
  | { type: 'TICK'; elapsedSeconds: number }
  | { type: 'REPLACE_STATE'; nextState: GameState };

function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'CLICK':
      return clickGame(state);
    case 'BUY_BUILDING':
      return buyBuilding(state, action.buildingId, action.amount);
    case 'BUY_UPGRADE':
      return buyUpgrade(state, action.upgradeId);
    case 'TICK':
      return tickGame(state, action.elapsedSeconds);
    case 'REPLACE_STATE':
      return action.nextState;
    default:
      return state;
  }
}

export interface OfflineReward {
  gained: number;
  seconds: number;
}

export type ImportResult = { ok: true } | { ok: false; error: string };

interface GameContextValue {
  state: GameState;
  offlineReward: OfflineReward | null;
  dismissOfflineReward: () => void;
  playClick: () => void;
  purchaseBuilding: (buildingId: BuildingId, amount?: BuyAmount) => void;
  purchaseUpgrade: (upgradeId: UpgradeId) => void;
  exportData: () => string;
  importData: (encoded: string) => ImportResult;
  hardReset: () => void;
}

const GameContext = createContext<GameContextValue | null>(null);

interface InitialBootstrap {
  state: GameState;
  offlineReward: OfflineReward | null;
}

function loadInitialBootstrap(): InitialBootstrap {
  const loaded = loadFromStorage();
  if (!loaded) {
    return {
      state: createInitialState(),
      offlineReward: null,
    };
  }

  return {
    state: loaded.state,
    offlineReward:
      loaded.offlineGained > 0
        ? { gained: loaded.offlineGained, seconds: loaded.offlineSeconds }
        : null,
  };
}

export function GameProvider({ children }: { children: ReactNode }) {
  const bootstrapRef = useRef<InitialBootstrap | null>(null);
  if (bootstrapRef.current === null) {
    bootstrapRef.current = loadInitialBootstrap();
  }

  const [state, dispatch] = useReducer(gameReducer, bootstrapRef.current.state);
  const [offlineReward, setOfflineReward] = useState<OfflineReward | null>(
    bootstrapRef.current.offlineReward,
  );

  const stateRef = useRef(state);
  stateRef.current = state;

  // ゲームループ（100msごと、経過時間ベース）
  useEffect(() => {
    let lastTime = Date.now();
    const timerId = window.setInterval(() => {
      const now = Date.now();
      const elapsedSeconds = (now - lastTime) / 1000;
      lastTime = now;
      dispatch({ type: 'TICK', elapsedSeconds });
    }, 100);

    return () => {
      window.clearInterval(timerId);
    };
  }, []);

  // 自動セーブ（10秒ごと＋タブを閉じる・非表示時）
  useEffect(() => {
    const autoSaveId = window.setInterval(() => {
      saveToStorage(stateRef.current);
    }, 10_000);

    const handleBeforeUnload = () => {
      saveToStorage(stateRef.current);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        saveToStorage(stateRef.current);
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.clearInterval(autoSaveId);
      window.removeEventListener('beforeunload', handleBeforeUnload);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  const purchaseBuilding = (buildingId: BuildingId, amount: BuyAmount = 1) => {
    const nextState = buyBuilding(stateRef.current, buildingId, amount);
    if (nextState === stateRef.current) {
      return;
    }
    stateRef.current = nextState;
    dispatch({ type: 'BUY_BUILDING', buildingId, amount });
    saveToStorage(nextState);
  };

  const purchaseUpgrade = (upgradeId: UpgradeId) => {
    const nextState = buyUpgrade(stateRef.current, upgradeId);
    if (nextState === stateRef.current) {
      return;
    }
    stateRef.current = nextState;
    dispatch({ type: 'BUY_UPGRADE', upgradeId });
    saveToStorage(nextState);
  };

  const exportData = () => exportSaveString(stateRef.current);

  const importData = (encoded: string): ImportResult => {
    const parsed = importSaveString(encoded);
    if (!parsed) {
      return {
        ok: false,
        error: 'セーブデータの形式が正しくありません。文字列を確認してください。',
      };
    }

    stateRef.current = parsed.state;
    dispatch({ type: 'REPLACE_STATE', nextState: parsed.state });
    saveToStorage(parsed.state);
    setOfflineReward(null);
    return { ok: true };
  };

  const hardReset = () => {
    const fresh = createInitialState();
    clearStorage();
    stateRef.current = fresh;
    dispatch({ type: 'REPLACE_STATE', nextState: fresh });
    setOfflineReward(null);
  };

  const value: GameContextValue = {
    state,
    offlineReward,
    dismissOfflineReward: () => setOfflineReward(null),
    playClick: () => dispatch({ type: 'CLICK' }),
    purchaseBuilding,
    purchaseUpgrade,
    exportData,
    importData,
    hardReset,
  };

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame(): GameContextValue {
  const ctx = useContext(GameContext);
  if (!ctx) {
    throw new Error('useGame must be used within a GameProvider');
  }
  return ctx;
}
