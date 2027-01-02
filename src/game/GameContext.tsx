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
  applySaleBonus,
  buyBuilding,
  buyUpgrade,
  checkAchievements,
  clickGame,
  createInitialState,
  createSaleBadge,
  isSaleBadgeExpired,
  performPrestige,
  pickSaleEffect,
  scheduleNextSale,
  tickGame,
  type ActiveSaleBadge,
  type BuyAmount,
  type GameState,
  type SaleEffectType,
} from './engine';
import { formatNumber } from './format';
import {
  clearStorage,
  exportSaveString,
  importSaveString,
  loadFromStorage,
  saveToStorage,
} from './save';
import { pickSpeechLine, type SpeechTrigger } from './roomState';
import {
  loadSoundSettings,
  saveSoundSettings,
  soundManager,
  type SoundSettings,
} from './sound';

type GameAction =
  | { type: 'CLICK' }
  | { type: 'BUY_BUILDING'; buildingId: BuildingId; amount: BuyAmount }
  | { type: 'BUY_UPGRADE'; upgradeId: UpgradeId }
  | { type: 'PRESTIGE' }
  | { type: 'APPLY_SALE'; effect: SaleEffectType }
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
    case 'APPLY_SALE':
      return applySaleBonus(state, action.effect).nextState;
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

export type ToastInput =
  | { kind: 'achievement'; id: AchievementId }
  | { kind: 'sale'; title: string; message: string };

export type ToastItem = ToastInput & { key: number };

export interface HakuSpeechItem {
  key: number;
  text: string;
}

export type ImportResult = { ok: true } | { ok: false; error: string };

interface GameContextValue {
  state: GameState;
  offlineReward: OfflineReward | null;
  toasts: ToastItem[];
  activeSaleBadge: ActiveSaleBadge | null;
  soundSettings: SoundSettings;
  hakuSpeech: HakuSpeechItem | null;
  dismissOfflineReward: () => void;
  dismissToast: (key: number) => void;
  playClick: () => void;
  purchaseBuilding: (buildingId: BuildingId, amount?: BuyAmount) => void;
  purchaseUpgrade: (upgradeId: UpgradeId) => void;
  executePrestige: () => void;
  claimSaleBadge: () => void;
  toggleBgm: () => void;
  toggleSe: () => void;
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
      loaded.offlineGained > 0 && loaded.offlineSeconds >= 60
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
  const [activeSaleBadge, setActiveSaleBadge] = useState<ActiveSaleBadge | null>(null);
  const [soundSettings, setSoundSettings] = useState<SoundSettings>(() => loadSoundSettings());
  const [hakuSpeech, setHakuSpeech] = useState<HakuSpeechItem | null>(null);
  const speechSeqRef = useRef(0);
  const lastSpeechRef = useRef<string | null>(null);
  const speechTimerRef = useRef<number | null>(null);
  const nextSaleAtRef = useRef<number>(scheduleNextSale(Date.now()));

  const toastSeqRef = useRef(0);
  const [toasts, setToasts] = useState<ToastItem[]>(() =>
    bootstrapRef.current!.initialUnlocked.map((id) => {
      toastSeqRef.current += 1;
      return { key: toastSeqRef.current, kind: 'achievement', id };
    }),
  );

  const prevAchievementsRef = useRef(state.achievements);
  const stateRef = useRef(state);
  stateRef.current = state;
  const activeSaleRef = useRef(activeSaleBadge);
  activeSaleRef.current = activeSaleBadge;

  const pushToasts = (newItems: ToastInput[]) => {
    const added = newItems.map((item) => {
      toastSeqRef.current += 1;
      return { ...item, key: toastSeqRef.current } as ToastItem;
    });
    setToasts((current) => [...current, ...added]);

    const addedKeys = new Set(added.map((item) => item.key));
    window.setTimeout(() => {
      setToasts((current) => current.filter((item) => !addedKeys.has(item.key)));
    }, 4000);
  };

  const triggerHakuSpeech = (trigger: SpeechTrigger) => {
    const text = pickSpeechLine(trigger, lastSpeechRef.current);
    lastSpeechRef.current = text;
    speechSeqRef.current += 1;
    setHakuSpeech({ key: speechSeqRef.current, text });

    if (speechTimerRef.current !== null) {
      window.clearTimeout(speechTimerRef.current);
    }
    speechTimerRef.current = window.setTimeout(() => {
      setHakuSpeech(null);
      speechTimerRef.current = null;
    }, 3500);
  };

  // 新たに解放された実績を検知してトースト表示
  useEffect(() => {
    const prev = prevAchievementsRef.current;
    const newlyUnlocked: AchievementId[] = [];

    for (const def of ACHIEVEMENTS) {
      if (!prev[def.id] && state.achievements[def.id]) {
        newlyUnlocked.push(def.id);
      }
    }
    prevAchievementsRef.current = state.achievements;

    if (newlyUnlocked.length > 0) {
      pushToasts(newlyUnlocked.map((id) => ({ kind: 'achievement', id })));
      soundManager.playAchievement();
      triggerHakuSpeech('achievement');
    }
  }, [state.achievements]);

  // 初回マウント時のオフライン復帰トースト自動消去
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

  // ゲームループ（100msごと、経過時間ベース＋セールバッジ出現・期限チェック）
  useEffect(() => {
    let lastTime = Date.now();
    const timerId = window.setInterval(() => {
      const now = Date.now();
      const elapsedSeconds = (now - lastTime) / 1000;
      lastTime = now;
      dispatch({ type: 'TICK', elapsedSeconds });

      const currentBadge = activeSaleRef.current;
      if (currentBadge) {
        if (isSaleBadgeExpired(currentBadge, now)) {
          activeSaleRef.current = null;
          setActiveSaleBadge(null);
          nextSaleAtRef.current = scheduleNextSale(now);
        }
      } else if (now >= nextSaleAtRef.current) {
        const badge = createSaleBadge(now);
        activeSaleRef.current = badge;
        setActiveSaleBadge(badge);
        soundManager.playSale();
      }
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
        soundManager.handleVisibilityChange(true);
      } else {
        soundManager.handleVisibilityChange(false);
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
    soundManager.unlockFromUserGesture(soundSettings);
    const nextState = checkAchievements(
      buyBuilding(stateRef.current, buildingId, amount),
    ).nextState;
    if (nextState === stateRef.current) {
      return;
    }
    stateRef.current = nextState;
    dispatch({ type: 'BUY_BUILDING', buildingId, amount });
    saveToStorage(nextState);
    soundManager.playPurchase();
    triggerHakuSpeech('purchase');
  };

  const purchaseUpgrade = (upgradeId: UpgradeId) => {
    soundManager.unlockFromUserGesture(soundSettings);
    const nextState = checkAchievements(
      buyUpgrade(stateRef.current, upgradeId),
    ).nextState;
    if (nextState === stateRef.current) {
      return;
    }
    stateRef.current = nextState;
    dispatch({ type: 'BUY_UPGRADE', upgradeId });
    saveToStorage(nextState);
    soundManager.playPurchase();
    triggerHakuSpeech('purchase');
  };

  const executePrestige = () => {
    soundManager.unlockFromUserGesture(soundSettings);
    const nextState = checkAchievements(performPrestige(stateRef.current)).nextState;
    if (nextState === stateRef.current) {
      return;
    }
    stateRef.current = nextState;
    dispatch({ type: 'PRESTIGE' });
    saveToStorage(nextState);
    soundManager.playPrestige();
    triggerHakuSpeech('prestige');
  };

  const claimSaleBadge = () => {
    if (!activeSaleRef.current) {
      return;
    }
    soundManager.unlockFromUserGesture(soundSettings);
    const effect = pickSaleEffect();
    const result = applySaleBonus(stateRef.current, effect);
    const nextState = checkAchievements(result.nextState).nextState;

    stateRef.current = nextState;
    dispatch({ type: 'APPLY_SALE', effect });
    saveToStorage(nextState);
    soundManager.playSale();
    triggerHakuSpeech('sale');

    activeSaleRef.current = null;
    setActiveSaleBadge(null);
    nextSaleAtRef.current = scheduleNextSale(Date.now());

    if (effect === 'instant') {
      pushToasts([
        {
          kind: 'sale',
          title: '限定セール発動！',
          message: `即時獲得 +${formatNumber(result.instantGained)} pt`,
        },
      ]);
    } else if (effect === 'fever') {
      pushToasts([
        {
          kind: 'sale',
          title: '限定セール発動！',
          message: 'フィーバー：30秒間 消化速度 ×7！',
        },
      ]);
    } else {
      pushToasts([
        {
          kind: 'sale',
          title: '限定セール発動！',
          message: '積み増し：10分間 クリック獲得 ×10！',
        },
      ]);
    }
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
    activeSaleRef.current = null;
    setActiveSaleBadge(null);
    nextSaleAtRef.current = scheduleNextSale(Date.now());
  };

  const dismissToast = (key: number) => {
    setToasts((current) => current.filter((item) => item.key !== key));
  };

  const toggleBgm = () => {
    const next = { ...soundSettings, bgmEnabled: !soundSettings.bgmEnabled };
    setSoundSettings(next);
    saveSoundSettings(next);
    soundManager.unlockFromUserGesture(next);
  };

  const toggleSe = () => {
    const next = { ...soundSettings, seEnabled: !soundSettings.seEnabled };
    setSoundSettings(next);
    saveSoundSettings(next);
    soundManager.unlockFromUserGesture(next);
    if (next.seEnabled) {
      soundManager.playClick();
    }
  };

  const value: GameContextValue = {
    state,
    offlineReward,
    toasts,
    activeSaleBadge,
    soundSettings,
    hakuSpeech,
    dismissOfflineReward: () => setOfflineReward(null),
    dismissToast,
    playClick: () => {
      soundManager.unlockFromUserGesture(soundSettings);
      soundManager.playClick();
      dispatch({ type: 'CLICK' });
    },
    purchaseBuilding,
    purchaseUpgrade,
    executePrestige,
    claimSaleBadge,
    toggleBgm,
    toggleSe,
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
