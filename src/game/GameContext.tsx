import {
  createContext,
  useContext,
  useEffect,
  useReducer,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { ACHIEVEMENTS, type AchievementId, type BuildingId, type UpgradeId } from './data';
import {
  buyBuilding,
  buyUpgrade,
  checkAchievements,
  clickGame,
  createInitialState,
  performPrestige,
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
  | { type: 'PRESTIGE' }
  | { type: 'TICK'; elapsedSeconds: number }
  | { type: 'REPLACE_STATE'; nextState: GameState };

function applyAction(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'CLICK':
      return clickGame(state);
    case 'BUY_BUILDING':
      return buyBuilding(state, action.buildingId, action.amount);
    case 'BUY_UPGRADE':
      return buyUpgrade(state, action.upgradeId);
    case 'PRESTIGE':
      return performPrestige(state);
    case 'TICK':
      return tickGame(state, action.elapsedSeconds);
    case 'REPLACE_STATE':
      return action.nextState;
    default:
      return state;
  }
}

function gameReducer(state: GameState, action: GameAction): GameState {
  const next = applyAction(state, action);
  if (next === state) {
    return state;
  }
  return checkAchievements(next).nextState;
}

export interface OfflineReward {
  gained: number;
  seconds: number;
}

export interface AchievementToastItem {
  key: number;
  id: AchievementId;
}

export type ImportResult = { ok: true } | { ok: false; error: string };

interface GameContextValue {
  state: GameState;
  offlineReward: OfflineReward | null;
  toasts: AchievementToastItem[];
  dismissOfflineReward: () => void;
  dismissToast: (key: number) => void;
  playClick: () => void;
  purchaseBuilding: (buildingId: BuildingId, amount?: BuyAmount) => void;
  purchaseUpgrade: (upgradeId: UpgradeId) => void;
  executePrestige: () => void;
  exportData: () => string;
  importData: (encoded: string) => ImportResult;
  hardReset: () => void;
}

const GameContext = createContext<GameContextValue | null>(null);

interface InitialBootstrap {
  state: GameState;
  offlineReward: OfflineReward | null;
  initialUnlocked: AchievementId[];
}

function loadInitialBootstrap(): InitialBootstrap {
  const loaded = loadFromStorage();
  if (!loaded) {
    return {
      state: createInitialState(),
      offlineReward: null,
      initialUnlocked: [],
    };
  }

  const checked = checkAchievements(loaded.state);
  return {
    state: checked.nextState,
    offlineReward:
      loaded.offlineGained > 0
        ? { gained: loaded.offlineGained, seconds: loaded.offlineSeconds }
        : null,
    initialUnlocked: checked.newlyUnlocked,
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

  const toastSeqRef = useRef(0);
  const [toasts, setToasts] = useState<AchievementToastItem[]>(() =>
    bootstrapRef.current!.initialUnlocked.map((id) => {
      toastSeqRef.current += 1;
      return { key: toastSeqRef.current, id };
    }),
  );

  const prevAchievementsRef = useRef(state.achievements);
  const stateRef = useRef(state);
  stateRef.current = state;

  // 新たに解放された実績を検知してトースト表示（4秒後に自動消去）
  useEffect(() => {
    const prev = prevAchievementsRef.current;
    const newlyUnlocked: AchievementId[] = [];

    for (const def of ACHIEVEMENTS) {
      if (!prev[def.id] && state.achievements[def.id]) {
        newlyUnlocked.push(def.id);
      }
    }
    prevAchievementsRef.current = state.achievements;

    if (newlyUnlocked.length === 0) {
      return;
    }

    const added: AchievementToastItem[] = newlyUnlocked.map((id) => {
      toastSeqRef.current += 1;
      return { key: toastSeqRef.current, id };
    });

    setToasts((current) => [...current, ...added]);

    const addedKeys = new Set(added.map((item) => item.key));
    const timerId = window.setTimeout(() => {
      setToasts((current) => current.filter((item) => !addedKeys.has(item.key)));
    }, 4000);

    return () => {
      window.clearTimeout(timerId);
    };
  }, [state.achievements]);

  // 初回起動時のオフライン復帰トーストの自動消去
  useEffect(() => {
    if (toasts.length === 0) {
      return;
    }
    const keys = new Set(toasts.map((t) => t.key));
    const timerId = window.setTimeout(() => {
      setToasts((current) => current.filter((item) => !keys.has(item.key)));
    }, 4000);
    return () => {
      window.clearTimeout(timerId);
    };
    // 初回マウント時のみ
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
    const nextState = checkAchievements(
      buyBuilding(stateRef.current, buildingId, amount),
    ).nextState;
    if (nextState === stateRef.current) {
      return;
    }
    stateRef.current = nextState;
    dispatch({ type: 'BUY_BUILDING', buildingId, amount });
    saveToStorage(nextState);
  };

  const purchaseUpgrade = (upgradeId: UpgradeId) => {
    const nextState = checkAchievements(
      buyUpgrade(stateRef.current, upgradeId),
    ).nextState;
    if (nextState === stateRef.current) {
      return;
    }
    stateRef.current = nextState;
    dispatch({ type: 'BUY_UPGRADE', upgradeId });
    saveToStorage(nextState);
  };

  const executePrestige = () => {
    const nextState = checkAchievements(performPrestige(stateRef.current)).nextState;
    if (nextState === stateRef.current) {
      return;
    }
    stateRef.current = nextState;
    dispatch({ type: 'PRESTIGE' });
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

    prevAchievementsRef.current = parsed.state.achievements;
    stateRef.current = parsed.state;
    dispatch({ type: 'REPLACE_STATE', nextState: parsed.state });
    saveToStorage(parsed.state);
    setOfflineReward(null);
    return { ok: true };
  };

  const hardReset = () => {
    const fresh = createInitialState();
    clearStorage();
    prevAchievementsRef.current = fresh.achievements;
    stateRef.current = fresh;
    dispatch({ type: 'REPLACE_STATE', nextState: fresh });
    setOfflineReward(null);
    setToasts([]);
  };

  const dismissToast = (key: number) => {
    setToasts((current) => current.filter((item) => item.key !== key));
  };

  const value: GameContextValue = {
    state,
    offlineReward,
    toasts,
    dismissOfflineReward: () => setOfflineReward(null),
    dismissToast,
    playClick: () => dispatch({ type: 'CLICK' }),
    purchaseBuilding,
    purchaseUpgrade,
    executePrestige,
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
